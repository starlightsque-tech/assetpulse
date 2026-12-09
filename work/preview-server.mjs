/* Local preview stack for the tier work — serves the real site files and a
   small in-memory API that behaves like the live worker for the surface under
   test: /api/me (live tier), upgrades, limits, notifications and the admin
   upgrades review. Used for phone-viewport verification only. */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PORT = Number(process.env.PORT || 4173);

const LABELS = { free: 'Free', premium: 'Premium', supreme: 'Supreme', unlimited: 'VIP' };
const RANK = { free: 0, premium: 1, supreme: 2, unlimited: 3 };

const state = {
  member: {
    id: 9001, email: 'member@example.com', username: 'tierdemo', fullName: 'Tier Demo', country: 'Estonia',
    role: 'investor', tier: 'premium', emailVerified: true, kycStatus: 'verified', phone: '+372 5555 0101',
    since: '2025-11-02', referralCode: 'TIERDEMO', autoReinvest: true, hasPin: true, avatar: null,
  },
  admin: {
    id: 17, email: 'admin@assetpulse.com', username: 'admin', fullName: 'Assetpulse Operator', country: 'United States',
    role: 'admin', tier: 'premium', emailVerified: true, kycStatus: 'verified', phone: '',
    since: '2025-01-04', referralCode: 'ADMIN', avatar: null,
  },
  requests: [
    { id: 501, user_id: 9001, from_tier: 'premium', to_tier: 'supreme', fee: 500, method: 'crypto', status: 'pending', created_at: '2026-12-09 10:20:00', slip: null, full_name: 'Tier Demo', username: 'tierdemo', email: 'member@example.com' },
    { id: 502, user_id: 9001, from_tier: 'supreme', to_tier: 'unlimited', fee: 1500, method: 'crypto', status: 'pending', created_at: '2026-12-09 10:22:00', slip: null, full_name: 'Tier Demo', username: 'tierdemo', email: 'member@example.com' },
  ],
  notifications: [
    { id: 1, title: 'Account upgraded', body: 'Your account was upgraded to VIP. Your new limits and design are active.', kind: 'success', action_url: '/dashboard', action_lbl: 'Open dashboard', read_at: null, created_at: '2026-12-09 11:00:00' },
  ],
};

const tierName = (t) => LABELS[String(t || 'free').toLowerCase()] || 'Free';
const tierRank = (t) => (RANK[String(t || 'free').toLowerCase()] ?? 0);

function mePayload(user) {
  const bonus = user.id === 17 ? 174 : 240;
  return {
    ok: true,
    user: {
      ...user,
      tierName: tierName(user.tier),
      tierRank: tierRank(user.tier),
      canTransact: true,
      verifyChannel: 'email',
      tierSince: '2026-12-09 11:00:00',
    },
    balances: {
      prices: { BTC: 96000, ETH: 3250, USDT: 1, BNB: 640 },
      units: { BTC: user.id === 17 ? 0 : 0.02145, ETH: 0.82, USDT: 1250, BNB: 1.4 },
      depositUsd: 0, capital: 12500, wab: 820.5, bonus, total: 0,
    },
    slotsRemaining: user.id === 17 ? 3 : 2,
    slots: { total: user.tier === 'unlimited' ? 15 : user.tier === 'supreme' ? 9 : 5, used: 3, left: 2, exhausted: false },
    poolRate: 0.0184, poolDay: '2026-12-09', liveEarnings: 214.35, todayEstimate: 138.2, perSecond: 0.0016,
    activeCount: 3, pendingDeposits: 0, investments: [], ledger: [],
    notifications: user.id === 17 ? state.notifications : state.notifications,
    draft: null, unread: 1, referral: { count: 7, earned: 210 },
  };
}

function series() {
  const days = ['2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06', '2026-12-07', '2026-12-08', '2026-12-09'];
  return { ok: true, series: days.map((d, i) => ({ day: d, net_return: 1.1 + i * 0.06, tvl: 240000 + i * 4200 })), live: { day_pct: 1.42 }, today: { net_return: 1.42 } };
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.apk': 'application/vnd.android.package-archive' };

function who(req) {
  const raw = String(req.headers.cookie || '');
  const m = /(?:^|;\s*)ap_session=([^;]+)/.exec(raw);
  return m ? decodeURIComponent(m[1]) : '';
}

function json(res, obj, status = 200, headers = {}) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers });
  res.end(JSON.stringify(obj));
}

async function readBody(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch { return {}; }
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const p = url.pathname;
  const session = who(req);
  const user = session === 'admin' ? state.admin : session === 'member' ? state.member : null;

  if (p.startsWith('/api/')) {
    if (p === '/api/auth/login') {
      const b = await readBody(req);
      const id = String(b.identifier || b.email || b.username || '').toLowerCase();
      const token = id.includes('admin') ? 'admin' : 'member';
      return json(res, { ok: true, redirect: '/dashboard' }, 200, { 'set-cookie': `ap_session=${token}; Path=/; Max-Age=86400; SameSite=Lax` });
    }
    if (p === '/api/dev/reset') {
      state.member.tier = 'premium';
      state.requests.forEach((r, i) => { r.status = 'pending'; r.from_tier = i === 0 ? 'premium' : 'supreme'; });
      state.notifications.forEach((n) => { n.read_at = null; });
      return json(res, { ok: true });
    }
    if (p === '/api/dev/tier') {
      const v = String(url.searchParams.get('value') || '').toLowerCase();
      if (v in LABELS) state.member.tier = v;
      if (url.searchParams.get('notice') === '0') state.notifications.forEach((n) => { n.read_at = '2026-12-09 11:05:00'; });
      return json(res, { ok: true, tier: state.member.tier });
    }
    if (p === '/api/auth/logout') return json(res, { ok: true }, 200, { 'set-cookie': 'ap_session=; Path=/; Max-Age=0' });
    if (p === '/api/me') return json(res, user ? mePayload(user) : { ok: true, user: null });
    if (p === '/api/limits') return json(res, { ok: true, tier: user?.tier || 'free', tierName: tierName(user?.tier), limits: { deposit_once: 5000, withdraw_once: 2000, transfer_once: 5000, deposit_daily: 20000, withdraw_daily: 8000, transfer_daily: 20000, slots: 5 }, used: { deposit: 0, withdraw: 0, transfer: 0 } });
    if (p === '/api/upgrade') {
      const cur = user?.tier || 'free';
      return json(res, {
        ok: true, current: cur, currentName: tierName(cur),
        tiers: [
          { id: 'free', name: 'Free', fee: 0, blurb: 'The default account for every new investor.' },
          { id: 'premium', name: 'Premium', fee: 150, blurb: 'Basic VIP — a classier, faster workspace.' },
          { id: 'supreme', name: 'Supreme', fee: 500, blurb: 'VIP1 — priority processing and wider limits.' },
          { id: 'unlimited', name: 'VIP', fee: 1500, blurb: 'VIP2 — the highest one-time and daily limits.' },
        ],
        limits: {}, requests: state.requests.filter((r) => r.user_id === user?.id), methods: [{ id: 'crypto', label: 'Crypto' }],
        addresses: { BTC: 'bc1q-demo' }, pay: { methods: [{ id: 'crypto', label: 'Crypto', enabled: true }], crypto: {} },
      });
    }
    if (p === '/api/revenue/series') return json(res, series());
    if (p === '/api/notifications/read') { state.notifications.forEach((n) => { n.read_at = '2026-12-09 11:05:00'; }); return json(res, { ok: true }); }
    if (p === '/api/admin/upgrades' && user?.role === 'admin') return json(res, { ok: true, upgrades: state.requests });
    if (p === '/api/admin/upgrades/review' && user?.role === 'admin') {
      const b = await readBody(req);
      const r = state.requests.find((x) => Number(x.id) === Number(b.id));
      if (!r) return json(res, { ok: false, error: 'Upgrade request not found.' }, 404);
      if (r.status !== 'pending') return json(res, { ok: false, error: 'Already reviewed.' }, 409);
      r.status = b.action === 'approve' ? 'approved' : 'rejected';
      if (b.action === 'approve') {
        const target = r.user_id === 17 ? state.admin : state.member;
        target.tier = r.to_tier;
        state.notifications.unshift({ id: Date.now(), title: 'Account upgraded', body: `Your account was upgraded to ${tierName(r.to_tier)}. Your new limits and design are active.`, kind: 'success', action_url: '/dashboard', action_lbl: 'Open dashboard', read_at: null, created_at: '2026-12-09 11:06:00' });
      }
      return json(res, { ok: true, message: `User upgraded to ${r.to_tier}.` });
    }
    if (p.startsWith('/api/admin/')) return json(res, { ok: true, upgrades: state.requests, users: [], deposits: [], withdrawals: [], stats: {}, counts: {}, rows: [], items: [], requests: [] });
    if (p === '/api/public-config') return json(res, { ok: true, buttons: {} });
    if (p === '/api/notifications') return json(res, { ok: true, notifications: state.notifications });
    return json(res, { ok: true });
  }

  // static
  let file = path.join(ROOT, p);
  if (p === '/' || p === '') file = path.join(ROOT, 'index.html');
  else if (!path.extname(p)) file = path.join(ROOT, p + '.html');
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    const alt = path.join(ROOT, 'index.html');
    if (fs.existsSync(alt) && !path.extname(p)) file = alt;
    else { res.writeHead(404); return res.end('not found'); }
  }
  res.writeHead(200, { 'content-type': MIME[path.extname(file).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(file).pipe(res);
});

server.listen(PORT, '0.0.0.0', () => console.log(`preview http://127.0.0.1:${PORT}`));
