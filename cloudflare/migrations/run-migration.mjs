#!/usr/bin/env node
/* Guarded D1 migration runner for Assetpulse.
 *
 * SQLite has no "ADD COLUMN IF NOT EXISTS" and D1 aborts a multi-statement file
 * on the first duplicate-column error, so this runner splits a migration file
 * into statements and executes them one at a time. Errors that only mean "this
 * part of the migration is already applied" are reported as `skip`, never as a
 * failure; anything else stops the run with a non-zero exit code.
 *
 *   node cloudflare/migrations/run-migration.mjs \
 *     --db assetpulse_database \
 *     --file cloudflare/migrations/2026-12-14-index-fee-and-capital-source.sql
 *
 * Env: CLOUDFLARE_ACCOUNT_ID + CLOUDFLARE_API_TOKEN must see the account
 * (production account e9df2ba58c4555fd121c9175630770ad).
 */
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const args = process.argv.slice(2);
const get = (flag, fallback = null) => {
  const i = args.indexOf(flag);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const db = get('--db');
const file = get('--file');
const local = args.includes('--local');

if (!db || !file) {
  console.error('usage: node run-migration.mjs --db <database> --file <migration.sql> [--local]');
  process.exit(2);
}

/** Split SQL into statements, honouring '...' strings and -- line comments. */
function splitStatements(sql) {
  const out = [];
  let cur = '';
  let inStr = false;
  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (!inStr && ch === '-' && sql[i + 1] === '-') {
      const nl = sql.indexOf('\n', i);
      if (nl === -1) break;
      i = nl;
      cur += '\n';
      continue;
    }
    if (ch === "'") {
      inStr = !inStr;
      cur += ch;
      continue;
    }
    if (ch === ';' && !inStr) {
      if (cur.trim()) out.push(cur.trim());
      cur = '';
      continue;
    }
    cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

const ALREADY_APPLIED = [
  /duplicate column name/i,
  /already exists/i,
  /UNIQUE constraint failed: sqlite_master/i
];

const sqlText = readFileSync(file, 'utf8');
const statements = splitStatements(sqlText);
console.log(`[migrate] ${db} ← ${file}: ${statements.length} statement(s)${local ? ' (local)' : ' (remote)'}`);

let applied = 0, skipped = 0, failed = 0;
for (const [i, stmt] of statements.entries()) {
  const label = stmt.replace(/\s+/g, ' ').slice(0, 80);
  const res = spawnSync(
    'npx',
    ['--yes', 'wrangler@3', 'd1', 'execute', db, local ? '--local' : '--remote', '--json', '--command', stmt],
    { encoding: 'utf8', timeout: 180000 }
  );
  const out = `${res.stdout || ''}${res.stderr || ''}`;
  if (res.status === 0 && /"success"\s*:\s*true/.test(res.stdout || '')) {
    applied++;
    console.log(`  ✓ ${i + 1}/${statements.length} ${label}`);
    continue;
  }
  const already = ALREADY_APPLIED.some((re) => re.test(out));
  if (already) {
    skipped++;
    console.log(`  ↷ ${i + 1}/${statements.length} already applied — ${label}`);
    continue;
  }
  failed++;
  console.error(`  ✗ ${i + 1}/${statements.length} FAILED — ${label}`);
  console.error(out.trim().split('\n').slice(-12).join('\n'));
  break;
}

console.log(`[migrate] done: ${applied} applied, ${skipped} skipped, ${failed} failed`);
process.exit(failed ? 1 : 0);
