#!/usr/bin/env node
/* Regression check for the direct PostgreSQL (PgBouncer + postgres.js) path.
   Runs the real bundled worker/app-worker.js:
   - without DATABASE_URL the D1 fallback + route validation still work;
   - with an unreachable DATABASE_URL login returns JSON 503 (not 500 Internal error);
   - fetch and scheduled both hand sql.end() to ctx.waitUntil();
   - source guards: no HYPERDRIVE, max: 1, prepare: false, postgres dependency present.
   No database credentials or network are required. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const worker = (await import(path.join(ROOT, 'worker/app-worker.js'))).default;
const mkCtx = () => {
  const calls = [];
  return { calls, waitUntil(p) { calls.push(p); }, passThroughOnException() {} };
};

const envNoDb = { SESSION_SECRET: 'test', CACHE: { async get() { return null; }, async put() {} } };
const health = await worker.fetch(new Request('https://x.test/api/health'), envNoDb, mkCtx());
assert.equal(health.status, 200);
const validation = await worker.fetch(new Request('https://x.test/api/auth/login', {
  method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}',
}), envNoDb, mkCtx());
assert.equal(validation.status, 400);
assert.equal((await validation.json()).error, 'Enter your email or username.');

const ctx = mkCtx();
const envBad = {
  SESSION_SECRET: 'test',
  DATABASE_URL: 'postgres://user:pass@127.0.0.1:1/db?sslmode=disable',
  CACHE: { async get() { return null; }, async put() {} },
};
const login = await worker.fetch(new Request('https://x.test/api/auth/login', {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ identifier: 'a@b.test', password: 'x' }),
}), envBad, ctx);
const body = await login.json();
assert.equal(login.status, 503, JSON.stringify(body));
assert.equal(body.ok, false);
assert.match(String(body.error), /unavailable/i);
assert.ok(ctx.calls.length >= 1, 'fetch must pass sql.end() to ctx.waitUntil()');
await Promise.allSettled(ctx.calls);

const cronCtx = mkCtx();
await worker.scheduled({ cron: '* * * * *' }, envBad, cronCtx);
assert.ok(cronCtx.calls.length >= 1, 'scheduled must pass sql.end() to ctx.waitUntil()');
await Promise.allSettled(cronCtx.calls);

const src = fs.readFileSync(path.join(ROOT, 'worker/app-worker.js'), 'utf8');
assert.ok(!src.includes('HYPERDRIVE'), 'HYPERDRIVE must not remain in the worker bundle');
assert.ok(src.includes('makeDirectSql'), 'direct postgres.js factory must exist');
assert.match(src, /max:\s*1/);
assert.match(src, /prepare:\s*false/);
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
assert.ok(pkg.dependencies && pkg.dependencies.postgres, 'postgres package must be a dependency');
console.log('direct-pg regression tests passed');
