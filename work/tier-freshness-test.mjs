/* Tier freshness proof — runs the REAL deployed worker bundle (worker/app-worker.js)
   against a mock DB + KV. It reproduces the production bug shape:
     · the KV session mirror (written at sign-in) still says tier "premium"
     · the users row was changed to "unlimited" by the admin approval
   and asserts that /api/me answers with the live row (unlimited / VIP) on the
   very next request, without a re-login, and that a dead DB still falls back
   to the mirror (degraded mode preserved). */
import worker from '../worker/app-worker.js';

const KV_PREFIX = 'auth:sess:';
const token = 'test-token-abc';

const mirrorUser = {
  id: 4242, email: 'tier-test@example.com', username: 'tiertest', full_name: 'Tier Test',
  role: 'user', status: 'active', tier: 'premium', email_verified: 1, country: 'EE',
  created_at: '2026-01-01 00:00:00', tier_since: '2026-01-01 00:00:00', avatar: null,
};
const liveRow = { ...mirrorUser, tier: 'unlimited', tier_since: '2026-12-09 11:00:00' };

function makeKV() {
  const map = new Map();
  map.set(KV_PREFIX + token, JSON.stringify({ uid: mirrorUser.id, exp: Date.now() + 1e9, u: mirrorUser }));
  return {
    async get(k, type) { const v = map.get(k); if (v == null) return null; return type === 'json' ? JSON.parse(v) : v; },
    async put(k, v) { map.set(k, v); },
    async delete(k) { map.delete(k); },
    map,
  };
}

function makeDB(state) {
  const stmt = (sql) => {
    let binds = [];
    const api = {
      bind(...a) { binds = a; return api; },
      async first() {
        if (/SELECT \* FROM users WHERE id = \?/i.test(sql)) {
          if (state.down) throw new Error('database unavailable');
          return { ...state.user };
        }
        if (/FROM settings/i.test(sql)) return null;
        return null;
      },
      async all() {
        return { results: [], meta: {} };
      },
      async run() {
        return { success: true, meta: { changes: 1 } };
      },
    };
    return api;
  };
  return { prepare: stmt, async batch(list) { return Promise.all(list.map((s) => s.run())); } };
}

async function me(state, kv) {
  const env = { DB: makeDB(state), CACHE: kv || makeKV() };
  const res = await worker.fetch(new Request('https://assetpulse-app.pages.dev/api/me', {
    headers: { cookie: `ap_session=${token}` },
  }), env, { waitUntil() {}, passThroughOnException() {} });
  const body = await res.json().catch(() => null);
  return { status: res.status, body };
}

const state = { user: mirrorUser, down: false };
const kv = makeKV();
const first = await me(state, kv);
state.user = liveRow;
const second = await me(state, kv);
state.down = true;
const third = await me(state, kv);

const out = {
  mirrorSays: mirrorUser.tier,
  dbSays: liveRow.tier,
  first: { status: first.status, tier: first.body?.user?.tier, tierName: first.body?.user?.tierName },
  afterAdminWrite: { status: second.status, tier: second.body?.user?.tier, tierName: second.body?.user?.tierName },
  dbDownFallback: { status: third.status, tier: third.body?.user?.tier, tierName: third.body?.user?.tierName },
};
console.log(JSON.stringify(out, null, 2));

const checks = [
  ['first load reads the live row, not the mirror', first.body?.user?.tier === 'premium'],
  ['next load after the approval shows the new tier', second.body?.user?.tier === 'unlimited'],
  ['canonical name travels with it', second.body?.user?.tierName === 'VIP'],
  ['degraded mode (tier read fails) still answers from the mirror', third.body?.user?.tier === 'unlimited'],
];
let failed = 0;
for (const [name, ok] of checks) { console.log((ok ? 'PASS ' : 'FAIL ') + name); if (!ok) failed++; }
process.exit(failed ? 1 : 0);
