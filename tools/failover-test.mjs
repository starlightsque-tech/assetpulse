import { fileURLToPath } from 'node:url';
const WORKER = fileURLToPath(new URL('../failover-worker/src/index.js', import.meta.url));
const { default: worker } = await import(WORKER);

const kv = new Map();
const realNow = Date.now;
let offset = 0;
Date.now = () => realNow() + offset;
const env = {
  UPSTREAM: 'https://up.example',
  UPSTREAM_HEALTH_PATH: '/api/public-config',
  UPSTREAM_CRON_PATH: '/api/health/cron',
  QUEUE_SECRET: 'test-secret',
  AP_FAILOVER: {
    async get(k) { return kv.has(k) ? kv.get(k) : null; },
    async put(k, v) { kv.set(k, v); },
    async delete(k) { kv.delete(k); },
    async list({ prefix = '', limit = 1000 } = {}) {
      return { keys: [...kv.keys()].filter((k) => k.startsWith(prefix)).sort().slice(0, limit).map((name) => ({ name })) };
    },
  },
};

let mode = 'ok';
const calls = [];
globalThis.fetch = async (input, init = {}) => {
  const req = input instanceof Request ? input : new Request(String(input), init);
  const url = new URL(req.url);
  const body = req.method === 'GET' ? '' : await req.clone().text();
  calls.push({ url: url.pathname + url.search, method: req.method, body, idem: req.headers.get('x-ap-idem'), cookie: req.headers.get('cookie') });
  if (mode === 'quota') {
    return new Response(JSON.stringify({ ok: false, error: 'D1_ERROR: Exceeded daily rows read limit' }), { status: 500 });
  }
  if (url.pathname === '/api/plans') return new Response(JSON.stringify({ ok: true, plans: [{ slug: 'starter' }] }), { status: 200 });
  if (url.pathname === '/api/invest') return new Response(JSON.stringify({ ok: true, message: 'Plan activated.' }), { status: 200 });
  return new Response(JSON.stringify({ ok: true }), { status: 200 });
};
const ctx = { pending: [], waitUntil(p) { this.pending.push(p); return p; } };
const runCron = async () => { await worker.scheduled({}, env, ctx); await Promise.all(ctx.pending.splice(0)); };

const assert = (c, m) => { if (!c) { console.error('FAIL:', m); process.exitCode = 1; } else console.log('ok -', m); };

// 1. healthy GET is snapshotted
let r = await worker.fetch(new Request('https://app.example/api/plans'), env, ctx);
assert(r.status === 200, 'healthy GET passes through');
assert([...kv.keys()].some((k) => k.startsWith('snap:pub:/api/plans')), 'public GET snapshot written');

// 2. quota GET served from snapshot
mode = 'quota';
r = await worker.fetch(new Request('https://app.example/api/plans'), env, ctx);
let d = await r.json();
assert(r.status === 200 && r.headers.get('x-ap-fallback') === 'snapshot' && d.plans[0].slug === 'starter', 'quota GET served from snapshot');

// 3. quota write is queued with idempotency
const invest = () => new Request('https://app.example/api/invest', {
  method: 'POST', headers: { 'content-type': 'application/json', 'x-ap-idem': 'idem-1', cookie: 'ap_session=abc' },
  body: JSON.stringify({ planSlug: 'starter', amount: 500 }),
});
r = await worker.fetch(invest(), env, ctx);
d = await r.json();
assert(r.status === 202 && d.queued === true && d.ticket, 'quota invest queued (202)');
const qRaw = kv.get([...kv.keys()].find((k) => k.startsWith('q:')));
assert(qRaw.includes('sealed') && !qRaw.includes('ap_session=abc'), 'queue record is sealed (no cookie in KV plaintext)');

// 4. duplicate idempotency key is not queued twice
r = await worker.fetch(invest(), env, ctx);
d = await r.json();
assert(d.duplicate === true, 'duplicate investment is deduplicated');
assert([...kv.keys()].filter((k) => k.startsWith('q:')).length === 1, 'only one queue record');

// 5. cron while still over quota keeps the queue
await runCron();
assert([...kv.keys()].some((k) => k.startsWith('q:')), 'queue parked while D1 still over quota');

// 6. cron when healthy replays the investment once, as the same investor
mode = 'ok';
offset += 15 * 60 * 1000; // let the replay backoff window pass
const before = calls.length;
await runCron();
const replay = calls.slice(before).find((c) => c.url === '/api/invest' && c.method === 'POST');
assert(!!replay, 'queued investment replayed by cron');
assert(replay.cookie === 'ap_session=abc' && replay.idem === 'idem-1', 'replay keeps session + idempotency key');
assert(![...kv.keys()].some((k) => k.startsWith('q:')), 'queue drained after replay');
console.log(process.exitCode ? 'TESTS FAILED' : 'ALL TESTS PASSED');
