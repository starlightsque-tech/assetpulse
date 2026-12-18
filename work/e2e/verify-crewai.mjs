/* CrewAI integration regression tests against the REAL worker bundle + SQLite D1.
   Covers: internal endpoint auth (never open), account-status real data, escalate
   ticket/notification creation, knowledge endpoint, native CrewAI decision rules in
   chat, bridge fallback when CREWAI_URL is unreachable, bridge success path, and
   admin emran-ai status/provider aliases (OPEN_AI_KEY + Cloudflare Workers AI). */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeD1 } from './d1-sqlite.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DBFILE = '/tmp/ap-crewai-verify.db';
try { fs.rmSync(DBFILE); } catch (_) {}
const D = makeD1(DBFILE);
const db = D._db;

db.exec(`
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL, salt TEXT NOT NULL,
  full_name TEXT NOT NULL, country TEXT, role TEXT NOT NULL DEFAULT 'investor',
  bonus REAL NOT NULL DEFAULT 0, created_at TEXT NOT NULL DEFAULT (datetime('now')),
  kyc_status TEXT NOT NULL DEFAULT 'not started', auto_reinvest INTEGER NOT NULL DEFAULT 1,
  currency TEXT NOT NULL DEFAULT 'CAD', username TEXT, phone TEXT,
  tier TEXT NOT NULL DEFAULT 'free', avatar TEXT, email_verified INTEGER NOT NULL DEFAULT 0,
  verify_token TEXT, reset_token TEXT, reset_expires TEXT, last_seen TEXT,
  status TEXT NOT NULL DEFAULT 'active', referral_code TEXT, referred_by INTEGER,
  first_deposit_at TEXT, pin_hash TEXT, pin_salt TEXT, card_tier TEXT, tier_since TEXT,
  lang TEXT NOT NULL DEFAULT 'en', reinvest_slots INTEGER NOT NULL DEFAULT 2,
  reinvest_used INTEGER NOT NULL DEFAULT 0, reinvest_armed INTEGER NOT NULL DEFAULT 0,
  wheel_spins_available INTEGER NOT NULL DEFAULT 0, wheel_last_grant_at TEXT,
  telegram_chat_id TEXT, telegram_username TEXT, verify_channel TEXT DEFAULT 'email', language TEXT,
  notify_channel TEXT, withdraw_frozen INTEGER DEFAULT 0, admin_notes TEXT, risk_flag TEXT DEFAULT 'normal'
);
CREATE TABLE sessions (token TEXT PRIMARY KEY, user_id INTEGER NOT NULL, created_at TEXT DEFAULT (datetime('now')), expires_at TEXT NOT NULL);
CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE notifications (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, title TEXT, body TEXT, kind TEXT, action_url TEXT, action_lbl TEXT, read_at TEXT, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE ledger (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, investment_id INTEGER, bucket TEXT, kind TEXT, amount REAL, asset TEXT, note TEXT, entry_type TEXT, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE asset_balances (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, asset TEXT, amount REAL, updated_at TEXT DEFAULT (datetime('now')));
CREATE TABLE deposits (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, asset TEXT, amount REAL, usd_value REAL, status TEXT, slip TEXT, note TEXT, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE withdrawals (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, amount REAL, network TEXT, address TEXT, status TEXT, created_at TEXT DEFAULT (datetime('now')), reviewed_at TEXT);
CREATE TABLE tickets (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, thread_id INTEGER, case_id TEXT, email TEXT, name TEXT, subject TEXT, body TEXT, transcript TEXT, reason TEXT, status TEXT NOT NULL DEFAULT 'open', emailed INTEGER NOT NULL DEFAULT 0, created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now')));
CREATE TABLE chat_threads (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, case_id TEXT, case_name TEXT, status TEXT NOT NULL DEFAULT 'open', created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now')), resolved_at TEXT, resolved_by TEXT);
CREATE TABLE chat_messages (id INTEGER PRIMARY KEY AUTOINCREMENT, thread_id INTEGER NOT NULL, sender_id INTEGER, role TEXT NOT NULL, body TEXT NOT NULL, kind TEXT, meta TEXT, consumed_at TEXT, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE chat_attachments (id INTEGER PRIMARY KEY AUTOINCREMENT, thread_id INTEGER NOT NULL, user_id INTEGER, role TEXT, mime TEXT NOT NULL DEFAULT 'image/jpeg', filename TEXT, data TEXT NOT NULL, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE chat_guides (thread_id INTEGER PRIMARY KEY, flow TEXT NOT NULL, step INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL DEFAULT 'active', updated_at TEXT DEFAULT (datetime('now')), data TEXT);
CREATE TABLE worker_rules (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, match TEXT, reply TEXT NOT NULL, kind TEXT DEFAULT 'answer', mode TEXT NOT NULL DEFAULT 'reply', active INTEGER NOT NULL DEFAULT 1, priority INTEGER NOT NULL DEFAULT 100, hits INTEGER NOT NULL DEFAULT 0, updated_at TEXT DEFAULT (datetime('now')));
CREATE TABLE emran_instructions (id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, body TEXT NOT NULL, match TEXT, active INTEGER NOT NULL DEFAULT 1, priority INTEGER NOT NULL DEFAULT 100, updated_by TEXT, updated_at TEXT DEFAULT (datetime('now')));
CREATE TABLE worker_learning (id INTEGER PRIMARY KEY AUTOINCREMENT, question TEXT NOT NULL, answer TEXT NOT NULL, rule_id INTEGER, taught_by TEXT, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE worker_questions (id INTEGER PRIMARY KEY AUTOINCREMENT, question TEXT NOT NULL UNIQUE, topic TEXT, answered INTEGER NOT NULL DEFAULT 0, asked INTEGER NOT NULL DEFAULT 1, created_at TEXT DEFAULT (datetime('now')), updated_at TEXT DEFAULT (datetime('now')));
CREATE TABLE support_knowledge (id INTEGER PRIMARY KEY AUTOINCREMENT, topic TEXT NOT NULL DEFAULT 'General', question TEXT NOT NULL UNIQUE, answer TEXT NOT NULL, keywords TEXT, source TEXT NOT NULL DEFAULT 'app', updated_at TEXT DEFAULT (datetime('now')));
CREATE TABLE support_meta (key TEXT PRIMARY KEY, value TEXT);
CREATE TABLE support_flows (flow TEXT PRIMARY KEY, title TEXT NOT NULL, intro TEXT, done TEXT, keywords TEXT, steps TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1, updated_by TEXT, updated_at TEXT DEFAULT (datetime('now')));
CREATE TABLE faqs (id INTEGER PRIMARY KEY AUTOINCREMENT, question TEXT, answer TEXT, category TEXT, sort INTEGER, published INTEGER);
CREATE TABLE plans (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT, slug TEXT, daily_rate REAL, duration_days INTEGER, min_deposit REAL, max_deposit REAL, active INTEGER DEFAULT 1, sort_order INTEGER, risk TEXT);
CREATE TABLE chat_memory (user_id INTEGER PRIMARY KEY, name TEXT, email TEXT, language TEXT, last_emotion TEXT, last_intent TEXT, last_issue TEXT, summary TEXT, turns INTEGER DEFAULT 0, updated_at TEXT);
CREATE TABLE brain_events (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT NOT NULL, detail TEXT, created_at TEXT DEFAULT (datetime('now')));
`);

const insUser = db.prepare(`INSERT INTO users (email, password_hash, salt, full_name, role, username, tier, kyc_status, email_verified, status, bonus) VALUES (?, 'x', 'x', ?, ?, ?, ?, ?, ?, 'active', ?)`);
insUser.run('investor@test.local', 'Ada Obi', 'investor', 'investor1', 'premium', 'verified', 1, 5);
insUser.run('other@test.local', 'Other Person', 'investor', 'otheruser', 'free', 'pending', 0, 0);
insUser.run('admin@test.local', 'Admin User', 'admin', 'adminuser', 'unlimited', 'verified', 1, 0);
const U1 = db.prepare("SELECT id FROM users WHERE email = 'investor@test.local'").get().id;
const U2 = db.prepare("SELECT id FROM users WHERE email = 'other@test.local'").get().id;
const UA = db.prepare("SELECT id FROM users WHERE email = 'admin@test.local'").get().id;
db.prepare("INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, datetime('now', '+7 days'))").run('tok-investor', U1);
db.prepare("INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, datetime('now', '+7 days'))").run('tok-admin', UA);
db.prepare("INSERT INTO settings (key, value) VALUES ('price_BTC','60000'), ('price_ETH','3000'), ('price_BNB','500'), ('price_USDT','1')").run();
db.prepare("INSERT INTO asset_balances (user_id, asset, amount) VALUES (?, 'USDT', 100)").run(U1);
const insLedger = db.prepare("INSERT INTO ledger (user_id, bucket, kind, amount, note) VALUES (?, ?, ?, ?, ?)");
insLedger.run(U1, 'capital', 'deposit', 100, 'Capital credit');
insLedger.run(U1, 'wab', 'profit', 50, 'WAB credit');
insLedger.run(U1, 'bonus', 'referral', 5, 'Referral bonus');
insLedger.run(U2, 'capital', 'deposit', 999, 'OTHER USER SECRET LEDGER');
db.prepare("INSERT INTO deposits (user_id, asset, amount, usd_value, status) VALUES (?, 'USDT', 200, 200, 'pending')").run(U1);
db.prepare("INSERT INTO withdrawals (user_id, amount, network, address, status) VALUES (?, 30, 'TRC20', 'TAddr', 'pending')").run(U1);
db.prepare("INSERT INTO tickets (user_id, case_id, email, name, subject, body, reason, status) VALUES (?, 'case-OLD1', 'investor@test.local', 'Ada Obi', 'Existing ticket', 'old', 'human', 'open')").run(U1);
db.prepare("INSERT INTO support_knowledge (topic, question, answer, keywords, source) VALUES ('Deposits', 'How do deposits work?', 'Upload your payment slip after sending crypto; the admin approves it.', 'deposit slip', 'admin')").run();
db.prepare("INSERT INTO emran_instructions (title, body, match, active, priority) VALUES ('Be brief', 'Keep replies under 80 words.', '', 1, 10)").run();

const worker = (await import(path.join(ROOT, 'worker/app-worker.js'))).default;
const mem = new Map();
const CACHE = {
  async get(k, type) { const v = mem.get(k); if (v == null) return null; return type === 'json' ? JSON.parse(v) : v; },
  async put(k, v) { mem.set(k, String(v)); },
  async delete(k) { mem.delete(k); },
  async list() { return { keys: [] }; },
  async getWithMetadata(k, opts) { const v = await this.get(k, opts && opts.type); return { value: v, metadata: null }; }
};
const mkCtx = () => ({ waitUntil() {}, passThroughOnException() {} });
const baseEnv = () => ({ DB: D, SESSION_SECRET: 'test', ENVIRONMENT: 'test', CACHE, CREWAI_BRIDGE_SECRET: 'crew-secret-test' });

let passed = 0;
const ok = async (name, fn) => { await fn(); passed += 1; console.log('  ok  ' + name); };
const req = async (method, url, { env = baseEnv(), headers = {}, body, cookie } = {}) => {
  const h = new Headers(headers);
  if (cookie) h.set('cookie', `ap_session=${cookie}`);
  if (body !== undefined) h.set('content-type', 'application/json');
  const r = await worker.fetch(new Request(`https://x.test${url}`, { method, headers: h, body: body !== undefined ? JSON.stringify(body) : undefined }), env, mkCtx());
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (_) {}
  return { status: r.status, json, text };
};

/* 1 — internal endpoints are never open */
await ok('internal endpoints reject when CREWAI_BRIDGE_SECRET is unset (503)', async () => {
  const env = baseEnv(); delete env.CREWAI_BRIDGE_SECRET;
  const r = await req('POST', '/api/internal/crew/account-status', { env, headers: { 'x-crew-secret': 'anything' }, body: { user_id: U1 } });
  assert.equal(r.status, 503);
  assert.equal(r.json.ok, false);
});
await ok('internal endpoints reject missing and wrong secrets (401), accept header and Bearer', async () => {
  let r = await req('POST', '/api/internal/crew/account-status', { body: { user_id: U1 } });
  assert.equal(r.status, 401);
  r = await req('POST', '/api/internal/crew/account-status', { headers: { 'x-crew-secret': 'wrong' }, body: { user_id: U1 } });
  assert.equal(r.status, 401);
  r = await req('POST', '/api/internal/crew/account-status', { headers: { 'x-crew-secret': 'crew-secret-test' }, body: { user_id: U1 } });
  assert.equal(r.status, 200);
  assert.equal(r.json.ok, true);
  r = await req('POST', '/api/internal/crew/account-status', { headers: { authorization: 'Bearer crew-secret-test' }, body: { user_id: U1 } });
  assert.equal(r.status, 200);
});

/* 2 — account status returns real data only for requested user */
await ok('account-status returns real tier/KYC/balances/pending/tickets/ledger and no other user data', async () => {
  const r = await req('POST', '/api/internal/crew/account-status', { headers: { 'x-crew-secret': 'crew-secret-test' }, body: { user_id: U1 } });
  assert.equal(r.status, 200);
  const j = r.json;
  assert.equal(j.user.id, U1);
  assert.equal(j.user.tier, 'premium');
  assert.equal(j.user.kyc_status, 'verified');
  assert.equal(j.user.email_verified, true);
  assert.equal(j.balances.wab, 50);
  assert.equal(j.balances.capital, 100);
  assert.equal(j.balances.bonus, 5);
  assert.equal(j.balances.deposit_usd, 100);
  assert.equal(j.balances.total, 255);
  assert.equal(j.pending_deposits.count, 1);
  assert.equal(j.pending_deposits.items[0].amount, 200);
  assert.equal(j.pending_withdrawals.count, 1);
  assert.equal(j.pending_withdrawals.items[0].amount, 30);
  assert.equal(j.open_tickets.count, 1);
  assert.ok(j.recent_ledger.length >= 3);
  assert.ok(!r.text.includes('OTHER USER SECRET LEDGER'), 'must not leak other users ledger');
  assert.ok(!r.text.includes('other@test.local'), 'must not leak other users email');
  const r2 = await req('POST', '/api/internal/crew/account-status', { headers: { 'x-crew-secret': 'crew-secret-test' }, body: { user_id: U2 } });
  assert.equal(r2.json.user.tier, 'free');
  assert.equal(r2.json.balances.capital, 999);
  const r3 = await req('POST', '/api/internal/crew/account-status', { headers: { 'x-crew-secret': 'crew-secret-test' }, body: { user_id: 999999 } });
  assert.equal(r3.status, 404);
});

/* 3 — knowledge endpoint */
await ok('knowledge endpoint returns live support_knowledge entries and operator instructions', async () => {
  const r = await req('GET', '/api/internal/crew/knowledge', { headers: { 'x-crew-secret': 'crew-secret-test' } });
  assert.equal(r.status, 200);
  assert.ok(r.json.entries.some((e) => e.question === 'How do deposits work?'));
  assert.ok(r.json.instructions.some((i) => i.title === 'Be brief'));
  assert.ok(r.json.builtin.includes('AssetPulse'));
});

/* 4 — escalate creates a real ticket + admin notification */
await ok('escalate endpoint creates a real ticket and admin notification', async () => {
  const beforeTickets = db.prepare('SELECT COUNT(*) AS n FROM tickets').get().n;
  const beforeNotes = db.prepare("SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND title LIKE 'CrewAI escalation%'").get(UA).n;
  const r = await req('POST', '/api/internal/crew/escalate', {
    headers: { 'x-crew-secret': 'crew-secret-test' },
    body: { user_id: U1, issue_summary: 'Investor disputes a manual balance adjustment', priority: 'high' }
  });
  assert.equal(r.status, 200);
  assert.equal(r.json.ok, true);
  assert.ok(Number(r.json.ticket_id) > 0);
  assert.match(r.json.ticket_ref, /^AP-/);
  assert.equal(r.json.priority, 'high');
  const afterTickets = db.prepare('SELECT COUNT(*) AS n FROM tickets').get().n;
  assert.equal(afterTickets, beforeTickets + 1);
  const row = db.prepare('SELECT * FROM tickets WHERE id = ?').get(r.json.ticket_id);
  assert.equal(row.user_id, U1);
  assert.equal(row.reason, 'crewai_escalation');
  assert.match(row.subject, /\[CrewAI P2\]/);
  assert.match(row.body, /manual balance adjustment/i);
  const afterNotes = db.prepare("SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND title LIKE 'CrewAI escalation%'").get(UA).n;
  assert.ok(afterNotes > beforeNotes, 'admin notification created');
  const bad = await req('POST', '/api/internal/crew/escalate', { headers: { 'x-crew-secret': 'crew-secret-test' }, body: { user_id: U1 } });
  assert.equal(bad.status, 400);
});

/* 5 — native account status tool in chat */
await ok('native chat account question uses check_account_status and grounds reply in real data', async () => {
  const r = await req('POST', '/api/chat/message', {
    cookie: 'tok-investor',
    body: { body: 'Please check my KYC status and account tier' }
  });
  assert.equal(r.status, 200);
  assert.equal(r.json.ok, true);
  assert.match(r.json.reply, /verified/i);
  assert.match(r.json.reply, /Pending deposits:\*\* 1|pending deposits: 1/i);
  assert.match(r.json.reply, /\$50\.00/);
  assert.match(r.json.reply, /premium/i);
  assert.equal(r.json.crewai.tools_used[0], 'check_account_status');
  assert.equal(r.json.crewai.source, 'worker-native');
  assert.equal(r.json.crewai.escalated, false);
});

/* 6 — native escalation rule in chat creates ticket */
await ok('native chat dispute/manual override escalates via escalate_to_admin and creates ticket', async () => {
  const before = db.prepare('SELECT COUNT(*) AS n FROM tickets').get().n;
  const r = await req('POST', '/api/chat/message', {
    cookie: 'tok-investor',
    body: { body: 'I dispute this charge and I need a manual override of my balance' }
  });
  assert.equal(r.status, 200);
  assert.match(r.json.reply, /human admin/i);
  assert.equal(r.json.crewai.tools_used.includes('escalate_to_admin'), true);
  assert.equal(r.json.crewai.escalated, true);
  assert.ok(Number(r.json.crewai.ticket_id) > 0);
  const after = db.prepare('SELECT COUNT(*) AS n FROM tickets').get().n;
  assert.equal(after, before + 1);
  const row = db.prepare('SELECT * FROM tickets WHERE id = ?').get(r.json.crewai.ticket_id);
  assert.equal(row.reason, 'crewai_escalation');
});

/* 7 — outside knowledge base escalates instead of guessing */
await ok('native chat outside-knowledge question escalates to a human admin with ticket', async () => {
  const before = db.prepare('SELECT COUNT(*) AS n FROM tickets').get().n;
  const r = await req('POST', '/api/chat/message', {
    cookie: 'tok-investor',
    body: { body: 'Who won the underwater basket weaving contest in Atlantis?' }
  });
  assert.equal(r.status, 200);
  assert.match(r.json.reply, /human admin/i);
  assert.equal(r.json.crewai.escalated, true);
  assert.ok(Number(r.json.crewai.ticket_id) > 0);
  const after = db.prepare('SELECT COUNT(*) AS n FROM tickets').get().n;
  assert.equal(after, before + 1);
});

/* 8 — bridge fallback when CREWAI_URL is unreachable */
await ok('unreachable CREWAI_URL falls back to built-in engine (no crash, deterministic answer)', async () => {
  const env = { ...baseEnv(), CREWAI_URL: 'http://127.0.0.1:1' };
  let attempts = 0;
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    if (String(url).startsWith('http://127.0.0.1:1')) { attempts += 1; throw new Error('connect ECONNREFUSED'); }
    return realFetch(url, init);
  };
  try {
    const r = await req('POST', '/api/chat/message', {
      env, cookie: 'tok-investor',
      body: { body: 'Tell me about Assetpulse and how the platform works' }
    });
    assert.equal(r.status, 200);
    assert.ok(attempts >= 1, 'bridge was attempted');
    assert.match(r.json.reply, /AssetPulse is an \*\*index funding|index funding/i);
    assert.equal(r.json.crewai, null);
  } finally {
    globalThis.fetch = realFetch;
  }
});

/* 9 — bridge success path is used when reachable */
await ok('reachable CREWAI_URL response is used and source is exposed', async () => {
  const env = { ...baseEnv(), CREWAI_URL: 'https://crew.example.test' };
  let called = 0;
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    if (String(url).startsWith('https://crew.example.test')) {
      called += 1;
      assert.equal(url, 'https://crew.example.test/handle_offline_chat');
      assert.equal(init.headers['x-crew-secret'], 'crew-secret-test');
      const payload = JSON.parse(init.body);
      assert.equal(payload.user_id, U1);
      assert.equal(payload.user_message, 'Can you explain the P.I.E split?');
      return new Response(JSON.stringify({
        reply: 'The P.I.E split is 70% investors, 20% safety reserve, 10% operations.',
        tools_used: ['knowledge_base'], escalated: false, ticket_id: null, source: 'crewai'
      }), { status: 200, headers: { 'content-type': 'application/json' } });
    }
    return realFetch(url, init);
  };
  try {
    const r = await req('POST', '/api/chat/message', { env, cookie: 'tok-investor', body: { body: 'Can you explain the P.I.E split?' } });
    assert.equal(r.status, 200);
    assert.equal(called, 1);
    assert.match(r.json.reply, /70% investors/);
    assert.equal(r.json.crewai.source, 'crewai');
    assert.deepEqual(r.json.crewai.tools_used, ['knowledge_base']);
  } finally {
    globalThis.fetch = realFetch;
  }
});

/* 10 — guest chat still works and gets grounded account answer */
await ok('guest chat account question is handled gracefully with sign-in guidance', async () => {
  const g = await req('POST', '/api/chat/guest', { body: { visitor: true } });
  assert.equal(g.status, 200);
  assert.equal(g.json.guest, true);
  const cookieHeader = g.json && g.json.user ? null : null;
  // use the guest session cookie from the Set-Cookie header via a fresh request
  const raw = await worker.fetch(new Request('https://x.test/api/chat/guest', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ visitor: true }) }), baseEnv(), mkCtx());
  const setCookie = raw.headers.get('set-cookie') || '';
  const m = /ap_session=([^;]+)/.exec(setCookie);
  assert.ok(m, 'guest session cookie issued');
  const r = await req('POST', '/api/chat/message', { cookie: m[1], body: { body: 'What is my KYC status and balance?' } });
  assert.equal(r.status, 200);
  assert.match(r.json.reply, /visitor session|sign in/i);
  assert.equal(r.json.crewai.tools_used[0], 'check_account_status');
});

/* 12 — stream endpoint still falls back cleanly (client then uses message path) */
await ok('/api/chat/stream fallback still works for account questions', async () => {
  const r = await req('POST', '/api/chat/stream', { cookie: 'tok-investor', body: { body: 'What is my KYC status?' } });
  assert.equal(r.status, 200);
  assert.equal(r.json.stream, false);
  assert.equal(r.json.reason, 'fallback');
});

/* 11 — admin emran-ai exposes crewai status + accepts OPEN_AI_KEY and Cloudflare provider */
await ok('admin /api/admin/emran-ai exposes crewai status and OPEN_AI_KEY + Cloudflare Workers AI provider', async () => {
  const env = {
    ...baseEnv(),
    OPEN_AI_KEY: 'sk-openai-alias-test',
    CLOUDFLARE_ACCOUNT_ID: 'acct-test',
    CLOUDFLARE_API_TOKEN: 'cf-token-test'
  };
  const r = await req('GET', '/api/admin/emran-ai', { env, cookie: 'tok-admin' });
  assert.equal(r.status, 200);
  assert.equal(r.json.ok, true);
  assert.equal(r.json.crewai.url_set, false);
  assert.equal(r.json.crewai.secret_set, true);
  const cf = r.json.providers.find((p) => p.name === 'cloudflare');
  assert.ok(cf, 'cloudflare provider listed');
  assert.equal(cf.base_url, 'https://api.cloudflare.com/client/v4/accounts/acct-test/ai/v1');
  assert.equal(cf.model, '@cf/meta/llama-3.3-70b-instruct-fp8-fast');
  assert.equal(cf.key_set, true);
  assert.equal(r.json.key_set, true, 'OPEN_AI_KEY accepted as legacy key alias');
  assert.equal(r.json.key_source, 'env');
  assert.ok(!r.text.includes('sk-openai-alias-test'), 'raw key never returned');
  assert.ok(!r.text.includes('cf-token-test'), 'cf token never returned');
  const t = await req('POST', '/api/admin/emran-ai/crewai/test', { env, cookie: 'tok-admin', body: {} });
  assert.equal(t.status, 200);
  assert.equal(t.json.crewai.url_set, false);
  assert.equal(t.json.ok, false);
});

console.log(`\n${passed} CrewAI checks passed`);
