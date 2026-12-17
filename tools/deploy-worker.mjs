#!/usr/bin/env node
/**
 * Assetpulse — re-upload the `app` Worker from worker/app-worker.js, content only.
 *
 * Bindings (32 = D1 DB, BOOK_DB, KV, Hyperdrive + 28 secrets) and the cron
 * schedules are owned by the dashboard, not by this script: a content-only PUT
 * leaves them untouched. This script snapshots both before the upload and
 * aborts if they changed, then prints the after state as evidence.
 *
 *   CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... node tools/deploy-worker.mjs [--dry-run]
 */
import fs from 'node:fs';
import path from 'node:path';

const ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID || 'e9df2ba58c4555fd121c9175630770ad';
const TOKEN = process.env.CLOUDFLARE_API_TOKEN || '';
const WORKER = process.env.WORKER_NAME || 'app';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SRC = path.join(ROOT, 'worker/app-worker.js');
const BASE = `https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/workers/scripts/${WORKER}`;
const EXPECTED_CRONS = ['0 * * * *', '*/10 * * * *', '*/30 * * * *', '*/5 * * * *'];
const dryRun = process.argv.includes('--dry-run');

if (!TOKEN) { console.error('set CLOUDFLARE_API_TOKEN'); process.exit(2); }
const auth = { Authorization: `Bearer ${TOKEN}` };

async function api(url, init = {}) {
  const r = await fetch(url, { ...init, headers: { ...auth, ...(init.headers || {}) } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.success === false) throw new Error(`${init.method || 'GET'} ${url} → ${r.status} ${JSON.stringify(j.errors || j).slice(0, 300)}`);
  return j.result;
}

const snapshot = async () => {
  const settings = await api(`${BASE}/settings`);
  const bindings = (settings.bindings || []).map((b) => `${b.name}:${b.type}`).sort();
  let schedules = [];
  try {
    const s = await api(`${BASE}/schedules`);
    schedules = (s.schedules || []).map((x) => x.cron);
  } catch (_) {}
  return {
    bindings, schedules,
    compatibility_flags: settings.compatibility_flags || [],
    compatibility_date: settings.compatibility_date || null,
    observed_on: settings.observed_on || null,
    etag: settings.etag || null,
  };
};

const js = fs.readFileSync(SRC);
console.log(`source  ${path.relative(ROOT, SRC)}  ${js.length} bytes`);

const before = await snapshot();
console.log(`before  ${before.bindings.length} bindings, ${before.schedules.length} schedules: ${before.schedules.join(' | ')}`);

console.log(`        types: ${[...new Set(before.bindings.map((b) => b.split(':')[1]))].join(', ')}`);

if (dryRun) { console.log('dry-run — nothing uploaded'); process.exit(0); }

// multipart: metadata part must declare the module entry point
const boundary = '----apboundary' + Date.now();
const meta = Buffer.from(JSON.stringify({ main_module: 'worker.js' }));
const body = Buffer.concat([
  Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="metadata"\r\n\r\n`),
  meta,
  Buffer.from(`\r\n--${boundary}\r\nContent-Disposition: form-data; name="worker.js"; filename="worker.js"\r\nContent-Type: application/javascript+module\r\n\r\n`),
  js,
  Buffer.from(`\r\n--${boundary}--\r\n`)
]);

const res = await fetch(`${BASE}/content`, {
  method: 'PUT',
  headers: { ...auth, 'content-type': `multipart/form-data; boundary=${boundary}` },
  body
});
const out = await res.json().catch(() => ({}));
if (!res.ok || out.success === false) {
  console.error('upload failed:', res.status, JSON.stringify(out.errors || out).slice(0, 500));
  process.exit(1);
}
console.log(`upload  ok  etag=${out.result?.etag || '?'}  ${new Date().toISOString()}`);

/* postgres.js needs nodejs_compat (node:buffer, node:stream, node:events).
   PATCH only compatibility_flags so date, bindings and crons stay untouched. */
if (!before.compatibility_flags.includes('nodejs_compat')) {
  const flags = [...new Set([...before.compatibility_flags, 'nodejs_compat'])];
  try {
    await api(`${BASE}/settings`, {
      method: 'PATCH',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ compatibility_flags: flags }),
    });
    console.log(`flags   compatibility_flags=${flags.join(',')}`);
  } catch (e) {
    console.warn(`flags   could not enable nodejs_compat: ${String(e && e.message || e).slice(0, 200)}`);
  }
} else {
  console.log('flags   nodejs_compat already enabled');
}

const after = await snapshot();
console.log(`after   ${after.bindings.length} bindings, ${after.schedules.length} schedules: ${after.schedules.join(' | ')}`);

const same = JSON.stringify(before.bindings) === JSON.stringify(after.bindings);
console.log(`bindings ${same ? 'UNCHANGED' : 'CHANGED — INVESTIGATE'} (${after.bindings.filter((b) => /:secret_text$/.test(b)).length} secrets)`);
if (!same) {
  const lost = before.bindings.filter((b) => !after.bindings.includes(b));
  const added = after.bindings.filter((b) => !before.bindings.includes(b));
  console.log('  lost:', lost.join(', ') || 'none');
  console.log('  added:', added.join(', ') || 'none');
}
const cronsOk = EXPECTED_CRONS.every((c) => after.schedules.includes(c));
console.log(`schedules ${cronsOk ? 'INTACT (4/4)' : 'MISMATCH — expected ' + EXPECTED_CRONS.join(' | ')}`);

try {
  const deps = await api(`${BASE}/deployments`);
  const latest = (deps.deployments || [])[0];
  if (latest) console.log(`deployment ${latest.id} created ${latest.created_on} (${latest.source || 'api'})`);
} catch (_) {}

if (!same || !cronsOk) process.exit(1);
console.log('worker uploaded — content only, bindings and crons preserved.');
