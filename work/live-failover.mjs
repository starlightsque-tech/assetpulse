/**
 * Live failover/recovery proof against production.
 *
 * Temporarily points the Worker's GROQ_API_KEY secret at a deliberately invalid
 * value (never printed), sends 3 messages (must be answered by Cerebras), then
 * restores the real key from the sandbox env, waits out the 60 s cooldown and
 * sends one more message (must be handled by Groq again). The real key is never
 * written to disk or printed; restore runs even on failure.
 */
import fs from 'node:fs';

const BASE = 'https://app.assetpulse.workers.dev';
const ACCOUNT = 'e9df2ba58c4555fd121c9175630770ad';
const CF = process.env.CLOUDFLAR;
const GROQ_KEY = process.env.GROQ_KEY;
const EMAIL = process.env.TEST_EMAIL || '';
const PASS = process.env.TEST_PASS || '';
if (!CF || !GROQ_KEY || !EMAIL || !PASS) throw new Error('CLOUDFLAR, GROQ_KEY, TEST_EMAIL, TEST_PASS required');

const setGroqSecret = async (text) => {
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/workers/scripts/app/secrets`, {
    method: 'PUT',
    headers: { authorization: `Bearer ${CF}`, 'content-type': 'application/json' },
    body: JSON.stringify({ name: 'GROQ_API_KEY', text, type: 'secret_text' }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.success === false) throw new Error(`secret update failed ${r.status} ${JSON.stringify(j.errors || {}).slice(0, 200)}`);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const cookie = await (async () => {
  const r = await fetch(`${BASE}/api/auth/login`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ email: EMAIL, password: PASS }),
  });
  const c = (r.headers.getSetCookie ? r.headers.getSetCookie() : [r.headers.get('set-cookie')])
    .filter(Boolean).map((x) => String(x).split(';')[0]).join('; ');
  const j = await r.json();
  if (!j.ok) throw new Error('login failed');
  return c;
})();

const ask = async (label) => {
  const t = Date.now();
  const r = await fetch(`${BASE}/api/chat/message`, {
    method: 'POST', headers: { 'content-type': 'application/json', cookie },
    body: JSON.stringify({ body: label }),
  });
  const j = await r.json().catch(() => ({}));
  const row = { label, ok: !!j.ok, provider: j.provider || null, engine: j.engine || null, model: j.model || null, latency_ms: j.latency_ms || Date.now() - t, reply: String(j.reply || '').slice(0, 220) };
  console.log(`  ${row.provider || row.engine || (row.ok ? 'deterministic' : 'ERROR')} / ${row.model || '-'} / ${row.latency_ms} ms`);
  return row;
};

const out = { note: 'GROQ_API_KEY temporarily invalidated; real key restored in finally', steps: [] };
const QUESTIONS = [
  'Why does AssetPulse use several trading algorithms instead of just one?',
  'Who manages the portfolio and how are the strategies selected?',
  'How does diversifying across strategies help the platform?',
];
try {
  await setGroqSecret('invalid-key-intentional-failover-test');
  await sleep(15000);
  console.log('Groq disabled — expecting Cerebras:');
  for (const q of QUESTIONS) { out.steps.push(await ask(q)); await sleep(12000); }

  await setGroqSecret(GROQ_KEY);
  console.log('Groq key restored — waiting 70 s for the cooldown to expire…');
  out.restored_at = new Date().toISOString();
  await sleep(70000);
  console.log('Recovery message — expecting Groq:');
  out.steps.push(await ask('Which slice of the pie is shared with active investors?'));
} finally {
  await setGroqSecret(GROQ_KEY).catch((e) => console.error('RESTORE FAILED', e.message));
  fs.writeFileSync(new URL('./live-failover-results.json', import.meta.url), JSON.stringify(out, null, 2));
}

const failed = out.steps.slice(0, 3).filter((s) => s.provider !== 'cerebras');
const recovery = out.steps[3];
console.log(`\nfailover: ${out.steps.slice(0, 3).map((s) => s.provider).join(', ')}`);
console.log(`recovery: ${recovery ? recovery.provider : 'missing'}`);
if (failed.length || !recovery || recovery.provider !== 'groq') process.exit(1);
