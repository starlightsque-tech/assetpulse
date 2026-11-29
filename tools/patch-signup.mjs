#!/usr/bin/env node
/* Assetpulse — apply the D1-quota-safe signup fix to a downloaded Worker bundle.
 *
 * The `app` Worker is deployed directly and its source is not in this repo.
 * This script replaces two functions with the versions in worker-patches/ that
 * survive an exhausted D1 daily row-read limit. It refuses to run twice and
 * aborts if the bundle layout changed.
 *
 *   curl -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" \
 *     "https://api.cloudflare.com/client/v4/accounts/$CLOUDFLARE_ACCOUNT_ID/workers/scripts/app" \
 *     -o /tmp/app.multipart
 *   node tools/patch-signup.mjs /tmp/app.multipart /tmp/worker-patched.js
 *
 * Then upload content only (bindings, secrets and cron schedules are preserved):
 *   see worker-patches/README.md for the multipart request.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const fixtures = path.join(here, '..', 'worker-patches');
const FUNCTIONS = ['uniqueUsername', 'uniqueRefCode'];

const [input, output] = process.argv.slice(2);
if (!input || !output) {
  console.error('usage: patch-signup.mjs <worker.multipart|worker.js> <output.js>');
  process.exit(2);
}

function extract(raw) {
  if (!raw.includes('Content-Disposition: form-data')) return raw;
  const boundary = raw.split('\r\n', 1)[0].trim();
  const start = raw.indexOf('\r\n\r\n') + 4;
  const end = raw.indexOf('\r\n' + boundary, start);
  if (start < 4 || end < 0) throw new Error('unexpected multipart layout');
  return raw.slice(start, end);
}

let source = extract(fs.readFileSync(input).toString('utf8'));

for (const name of FUNCTIONS) {
  const replacement = fs.readFileSync(path.join(fixtures, `${name}.js.txt`), 'utf8').trimEnd();
  const start = source.indexOf(`async function ${name}(`);
  const end = source.indexOf(`__name(${name},`, start);
  if (start < 0 || end < 0) {
    console.error(`cannot locate ${name} — bundle layout changed, aborting`);
    process.exit(1);
  }
  const current = source.slice(start, end).trimEnd();
  if (current === replacement) {
    console.log(`${name}: already patched`);
    continue;
  }
  if (!current.includes('env2.DB.prepare') || current.includes('let hit = null')) {
    console.error(`${name}: unexpected function body, aborting`);
    process.exit(1);
  }
  source = source.slice(0, start) + replacement + '\n' + source.slice(end);
  console.log(`${name}: patched`);
}

fs.writeFileSync(output, source);
console.log(`written ${output} (${source.length} bytes)`);
