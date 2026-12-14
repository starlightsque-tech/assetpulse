/* Verification harness — index funding fee, capital source, trade losses.
   Runs the REAL worker bundle (worker/app-worker.js) against throwaway
   node:sqlite databases, so every assertion exercises production code paths.

   node work/verify-index-fee-pool.mjs
*/
import { makeD1 } from './e2e/d1-sqlite.mjs';
import worker, { __apEngine as eng } from '../worker/app-worker.js';

let pass = 0;
let fail = 0;
const failures = [];
async function check(name, fn) {
  try {
    await fn();
    pass++;
    console.log(`  PASS  ${name}`);
  } catch (e) {
    fail++;
    failures.push(`${name}: ${e.message}`);
    console.log(`  FAIL  ${name} — ${e.message}`);
  }
}
function eq(actual, expected, label) {
  if (actual !== expected) throw new Error(`${label || 'value'}: expected ${expected}, got ${actual}`);
}
function close(actual, expected, tol, label) {
  if (Math.abs(Number(actual) - Number(expected)) > tol) throw new Error(`${label || 'value'}: expected ~${expected}, got ${actual}`);
}
const day = (offset = 0) => new Date(Date.now() + offset * 864e5).toISOString().slice(0, 10);

/* ------------------------------------------------------------------ schemas */
function engineSchema(db) {
  db.exec(`
    CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE users (
      id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT, full_name TEXT, email TEXT,
      role TEXT DEFAULT 'user', status TEXT DEFAULT 'active', tier TEXT DEFAULT 'starter',
      auto_reinvest INTEGER DEFAULT 0, reinvest_slots INTEGER DEFAULT 0,
      reinvest_used INTEGER DEFAULT 0, reinvest_armed INTEGER DEFAULT 0);
    CREATE TABLE plans (
      id INTEGER PRIMARY KEY AUTOINCREMENT, slug TEXT, name TEXT, risk TEXT,
      daily_rate REAL, duration_days INTEGER, min_deposit REAL, max_deposit REAL,
      highlight INTEGER DEFAULT 0, sort_order INTEGER DEFAULT 0, active INTEGER DEFAULT 1,
      index_funding_fee REAL, created_at TEXT DEFAULT (datetime('now')));
    CREATE TABLE investments (
      id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, plan_id INTEGER,
      principal REAL, daily_rate REAL, duration_days INTEGER,
      started_at TEXT DEFAULT (datetime('now')), ends_at TEXT,
      status TEXT DEFAULT 'active', accrued_amount REAL DEFAULT 0,
      accrued_pool_days INTEGER DEFAULT 0, plan_name TEXT,
      settled_at TEXT, total_payout REAL, settled_profit REAL, reinvested INTEGER DEFAULT 0);
    CREATE TABLE ledger (
      id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, investment_id INTEGER,
      bucket TEXT, kind TEXT, amount REAL, note TEXT,
      created_at TEXT DEFAULT (datetime('now')));
    CREATE TABLE investor_pool_daily (
      day TEXT PRIMARY KEY, net_pnl REAL NOT NULL DEFAULT 0, investor_pool REAL NOT NULL DEFAULT 0,
      reserve REAL NOT NULL DEFAULT 0, treasury REAL NOT NULL DEFAULT 0,
      active_capital REAL NOT NULL DEFAULT 0, pool_rate REAL NOT NULL DEFAULT 0,
      distributed INTEGER NOT NULL DEFAULT 0, carried_in REAL NOT NULL DEFAULT 0,
      paid_amount REAL NOT NULL DEFAULT 0, remainder REAL NOT NULL DEFAULT 0,
      source TEXT NOT NULL DEFAULT 'portal', created_at TEXT NOT NULL DEFAULT (datetime('now')),
      capital_source TEXT, capital_users REAL DEFAULT 0, capital_company REAL DEFAULT 0, capital_note TEXT);
    CREATE TABLE plan_daily_returns (
      id INTEGER PRIMARY KEY AUTOINCREMENT, investment_id INTEGER NOT NULL, user_id INTEGER NOT NULL,
      day TEXT NOT NULL, principal REAL NOT NULL, pool_rate REAL NOT NULL, amount REAL NOT NULL,
      capped INTEGER NOT NULL DEFAULT 0, cap_note TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')));
    CREATE UNIQUE INDEX ux_plan_daily_returns ON plan_daily_returns(investment_id, day);
    CREATE TABLE payout_settlements (
      id INTEGER PRIMARY KEY AUTOINCREMENT, investment_id INTEGER NOT NULL UNIQUE, user_id INTEGER NOT NULL,
      plan_name TEXT, principal REAL NOT NULL, returns_sum REAL NOT NULL,
      multiplier_bp INTEGER NOT NULL DEFAULT 10000, profit REAL NOT NULL DEFAULT 0,
      total_payout REAL NOT NULL DEFAULT 0, reinvested INTEGER NOT NULL DEFAULT 0,
      gross_profit REAL, fee_pct REAL, fee_amount REAL, net_profit REAL,
      settled_at TEXT NOT NULL DEFAULT (datetime('now')));
    CREATE TABLE funding_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, kind TEXT NOT NULL,
      amount REAL NOT NULL DEFAULT 0, renews INTEGER NOT NULL DEFAULT 1, note TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')));
    CREATE TABLE index_funding_fees (
      id INTEGER PRIMARY KEY AUTOINCREMENT, investment_id INTEGER, user_id INTEGER,
      plan_name TEXT, gross_profit REAL, fee_pct REAL, fee_amount REAL, capital REAL,
      net_credited REAL, reinvested INTEGER DEFAULT 0, day TEXT,
      created_at TEXT DEFAULT (datetime('now')));
    CREATE UNIQUE INDEX ux_index_funding_fees_investment ON index_funding_fees(investment_id);
    CREATE TABLE slot_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL, kind TEXT NOT NULL,
      slots_total INTEGER NOT NULL DEFAULT 0, used_after INTEGER NOT NULL DEFAULT 0, note TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')));
    CREATE TABLE notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, title TEXT, body TEXT,
      kind TEXT, action_url TEXT, action_lbl TEXT, read_at TEXT,
      created_at TEXT DEFAULT (datetime('now')));
  `);
  db.exec(`INSERT INTO users (id, username, full_name, email, tier) VALUES (1, 'alice', 'Alice', 'a@x', 'starter');
           INSERT INTO plans (id, slug, name, daily_rate, duration_days, min_deposit, max_deposit, index_funding_fee)
             VALUES (1, 'starter', 'Starter', 2, 30, 100, 1000, NULL),
                    (2, 'waived', 'Waived plan', 2, 30, 100, 1000, 0),
                    (3, 'highfee', 'High fee plan', 2, 30, 100, 1000, 40);`);
  db.exec("INSERT OR IGNORE INTO settings (key, value) VALUES ('index_funding_fee_default','15')");
  db.exec('PRAGMA foreign_keys = OFF;');
}
function bookSchema(db) {
  db.exec(`
    CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE bots (id INTEGER PRIMARY KEY AUTOINCREMENT, handle TEXT UNIQUE, name TEXT,
      side TEXT, kind TEXT, status TEXT DEFAULT 'active', capital REAL DEFAULT 0,
      target_margin REAL DEFAULT 4, risk_appetite REAL DEFAULT .4,
      max_deploy REAL DEFAULT 50000, autonomy INTEGER DEFAULT 1, last_action_at TEXT);
    CREATE TABLE deals (id INTEGER PRIMARY KEY AUTOINCREMENT, partner_id INTEGER, kind TEXT,
      title TEXT, principal REAL, margin_pct REAL, fee REAL, opened_at TEXT DEFAULT (datetime('now')),
      settles_at TEXT, status TEXT DEFAULT 'proposed', realized_pnl REAL, settled_at TEXT,
      notes TEXT, bot_id INTEGER, signed_at TEXT, contract_hash TEXT, settlement_ref TEXT,
      projected_daily REAL DEFAULT 0, label TEXT, segment TEXT, realized_margin_pct REAL,
      result_status TEXT, closed_day TEXT);
    CREATE TABLE daily_turnup (id INTEGER PRIMARY KEY AUTOINCREMENT, cycle_date TEXT,
      source TEXT, ref_id INTEGER, amount REAL, created_at TEXT DEFAULT (datetime('now')));
    CREATE TABLE settlement_runs (id INTEGER PRIMARY KEY AUTOINCREMENT, cycle_date TEXT UNIQUE,
      gross_in REAL DEFAULT 0, losses REAL DEFAULT 0, fees REAL DEFAULT 0, net_pnl REAL DEFAULT 0,
      reserve_pct REAL, treasury_pct REAL, redeploy_pct REAL, reserve_amt REAL, treasury_amt REAL,
      redeploy_amt REAL, investor_pool_amt REAL DEFAULT 0, investor_pool_pct REAL,
      status TEXT DEFAULT 'closed', mirrored INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')));
    CREATE TABLE settlement_lines (id INTEGER PRIMARY KEY AUTOINCREMENT, run_id INTEGER,
      bucket TEXT, amount REAL, note TEXT);
    CREATE TABLE portal_ledger (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT, amount REAL,
      ref_type TEXT, ref_id INTEGER, note TEXT, created_by TEXT,
      created_at TEXT DEFAULT (datetime('now')));
    CREATE TABLE audit_log (id INTEGER PRIMARY KEY AUTOINCREMENT, actor TEXT, action TEXT,
      entity TEXT, entity_id INTEGER, detail TEXT, created_at TEXT DEFAULT (datetime('now')));
    CREATE TABLE bot_feed (id INTEGER PRIMARY KEY AUTOINCREMENT, kind TEXT, text TEXT,
      amount REAL DEFAULT 0, deal_id INTEGER, visibility TEXT DEFAULT 'admin',
      created_at TEXT DEFAULT (datetime('now')));
  `);
}
function makeEnv() {
  const DB = makeD1(':memory:');
  const BOOK = makeD1(':memory:');
  engineSchema(DB);
  bookSchema(BOOK);
  return { env: { DB, BOOK_DB: BOOK }, DB, BOOK };
}
const setting = (DB, k) => DB._db.prepare('SELECT value FROM settings WHERE key = ?').get(k)?.value;
const capBucket = (DB, uid = 1) => DB._db.prepare(
  "SELECT COALESCE(SUM(amount),0) AS s FROM ledger WHERE user_id = ? AND bucket = 'capital'"
).get(uid)?.s ?? 0;

/* ================================================================== run */
console.log('\nAssetpulse engine verification — index fee / capital source / trade losses\n');

const { env, DB, BOOK } = makeEnv();
await eng.ensureEngine(env);

await check('default index funding fee seeded at 15', async () => {
  eq(Number(setting(DB, 'index_funding_fee_default')), 15, 'default fee');
});

/* ---- capital source: real users ------------------------------------------ */
DB._db.prepare(`INSERT INTO investments (id, user_id, plan_id, principal, daily_rate, duration_days, started_at, ends_at, status)
  VALUES (50, 1, 1, 1000, 2, 30, ?, ?, 'active')`).run(day(-1) + ' 00:00:00', day(10) + ' 23:00:00');

await check('users day → source users, rate = pool ÷ active capital', async () => {
  const r = await eng.computePoolDay(env, day(0), 120);
  eq(r.capital_source, 'users', 'source');
  eq(r.capital_users, 1000, 'capital_users');
  eq(r.capital_company, 0, 'capital_company');
  close(r.pool_rate, 0.084, 1e-9, 'pool_rate'); // 70% of 120 = 84 ÷ 1000
  eq(r.investor_pool, 84, 'investor_pool');
});

await check('accrual = capital × pool_rate × plan daily_rate', async () => {
  const d = await eng.distributeDay(env, day(0), { force: true });
  eq(d.plans, 1, 'plans paid');
  const row = DB._db.prepare('SELECT amount FROM plan_daily_returns WHERE investment_id = 50 AND day = ?').get(day(0));
  // 1000 × 0.084 × 2% = 1.68
  close(row.amount, 1.68, 0.0001, 'accrued amount');
});

await check('a duplicate accrue run never increases the day total', async () => {
  const before = DB._db.prepare('SELECT SUM(amount) AS s, COUNT(*) AS n FROM plan_daily_returns WHERE day = ?').get(day(0));
  DB._db.prepare('UPDATE investor_pool_daily SET distributed = 0 WHERE day = ?').run(day(0));
  const again = await eng.distributeDay(env, day(0), { force: true });
  const after = DB._db.prepare('SELECT SUM(amount) AS s, COUNT(*) AS n FROM plan_daily_returns WHERE day = ?').get(day(0));
  eq(after.n, before.n, 'row count');
  close(after.s, before.s, 1e-9, 'day total');
  eq(again.plans, 1, 're-run updates the same row');
});

await check('a pool rate above the plan daily maximum is capped', async () => {
  const { env: ec, DB: dc } = makeEnv();
  await eng.ensureEngine(ec);
  /* $1,000 plan at 3%: theoretical max $30/day, tolerance 1.05 → $31.50.
     Active capital is one $100 plan, so the pool rate lands near 7.0. */
  dc._db.prepare(`INSERT INTO investments (id, user_id, plan_id, principal, daily_rate, duration_days, started_at, ends_at, status)
    VALUES (80, 1, 1, 100, 2, 30, ?, ?, 'active')`).run(day(-5) + ' 00:00:00', day(30) + ' 23:00:00');
  dc._db.prepare(`INSERT INTO plans (id, slug, name, daily_rate, duration_days, min_deposit, max_deposit)
    VALUES (9, 'g3', 'Growth', 3, 7, 100, 10000)`).run();
  dc._db.prepare(`INSERT INTO investments (id, user_id, plan_id, principal, daily_rate, duration_days, started_at, ends_at, status)
    VALUES (81, 1, 9, 1000, 3, 7, ?, ?, 'active')`).run(day(-5) + ' 00:00:00', day(30) + ' 23:00:00');
  const p = await eng.computePoolDay(ec, day(-1), 10000); // pool 700 ÷ 1100 = 0.636
  const out = await eng.distributeDay(ec, day(-1));
  if (!(out.capped_plans >= 1)) throw new Error('no plan cap applied');
  const capped = dc._db.prepare('SELECT amount, capped, cap_note FROM plan_daily_returns WHERE investment_id = 81').get();
  close(capped.amount, 31.5, 0.001, 'capped at 31.50');
  eq(capped.capped, 1, 'capped flag');
  if (!/capped at plan daily maximum/.test(capped.cap_note || '')) throw new Error('cap note missing');
  /* the same guard applies per plan: $100 at 2% maxes at $2.10 */
  const small = dc._db.prepare('SELECT amount, capped FROM plan_daily_returns WHERE investment_id = 80').get();
  close(small.amount, 2.1, 0.001, 'small plan capped at its own max');
  eq(small.capped, 1, 'small plan capped flag');
});

await check('a plan is never credited more cycles than it has lived', async () => {
  const { env: eu, DB: du } = makeEnv();
  await eng.ensureEngine(eu);
  du._db.prepare(`INSERT INTO investments (id, user_id, plan_id, principal, daily_rate, duration_days, accrued_pool_days, started_at, ends_at, status)
    VALUES (90, 1, 1, 1000, 2, 7, 7, ?, ?, 'active')`).run(day(-5) + ' 00:00:00', day(5) + ' 23:00:00');
  await eng.computePoolDay(eu, day(-1), 100);
  const out = await eng.distributeDay(eu, day(-1));
  eq(out.plans, 0, 'no extra cycle');
});

/* ---- capital source: company fallback ------------------------------------ */
const { env: env2, DB: DB2, BOOK: BOOK2 } = makeEnv();
await eng.ensureEngine(env2);
BOOK2._db.prepare(`INSERT INTO bots (handle, name, side, kind, status, capital) VALUES
  ('investor.ada.bot','Ada','investor','investor','active',5000),
  ('kanto.bot','Kanto','partner','merchant','active',3000)`).run();
BOOK2._db.prepare(`INSERT INTO deals (kind, title, principal, margin_pct, fee, status)
  VALUES ('trade','Copper lot',8000,4,8,'active')`).run();

await check('zero users → company desk fallback uses live trade book', async () => {
  const r = await eng.computePoolDay(env2, day(0), 100);
  eq(r.capital_source, 'company', 'source');
  eq(r.capital_users, 0, 'capital_users');
  eq(r.capital_company, 8000, 'capital_company'); // max(bots 8000, active deals 8000)
  close(r.pool_rate, 70 / 8000, 1e-9, 'pool_rate');
  const row = DB2._db.prepare('SELECT capital_source, capital_company, capital_note FROM investor_pool_daily WHERE day = ?').get(day(0));
  eq(row.capital_source, 'company', 'stored source');
  eq(row.capital_company, 8000, 'stored company capital');
  if (!/company desk capital/.test(row.capital_note || '')) throw new Error('missing company note');
});

await check('a new active plan flips the day back to users', async () => {
  DB2._db.prepare(`INSERT INTO investments (id, user_id, plan_id, principal, daily_rate, duration_days, started_at, ends_at, status)
    VALUES (60, 1, 1, 2500, 2, 30, ?, ?, 'active')`).run(day(-1) + ' 00:00:00', day(10) + ' 23:00:00');
  const r = await eng.computePoolDay(env2, day(-1), 200);
  eq(r.capital_source, 'users', 'source');
  eq(r.capital_users, 2500, 'capital_users');
  eq(r.capital_company, 0, 'capital_company');
});

/* ---- negative day -------------------------------------------------------- */
await check('negative day posts pool 0 and carries the loss', async () => {
  const { env: e3, DB: d3 } = makeEnv();
  await eng.ensureEngine(e3);
  d3._db.prepare(`INSERT INTO investments (id, user_id, plan_id, principal, daily_rate, duration_days, started_at, ends_at, status)
    VALUES (70, 1, 1, 1000, 2, 30, ?, ?, 'active')`).run(day(-2) + ' 00:00:00', day(10) + ' 23:00:00');
  const r = await eng.computePoolDay(e3, day(-1), -75);
  eq(r.investor_pool, 0, 'pool');
  eq(r.pool_rate, 0, 'rate');
  eq(r.carried_in, -75, 'carried_in');
  const row = d3._db.prepare('SELECT investor_pool, carried_in, reserve, treasury FROM investor_pool_daily WHERE day = ?').get(day(-1));
  eq(row.investor_pool, 0, 'stored pool');
  eq(row.carried_in, -75, 'stored carried_in');
  eq(row.reserve, 0, 'reserve');
  eq(row.treasury, 0, 'treasury');
});

/* ---- index funding fee at maturity -------------------------------------- */
function matureInvestment(db, id, principal, accrued, planId, planName) {
  db._db.prepare(`INSERT INTO investments (id, user_id, plan_id, principal, daily_rate, duration_days,
      started_at, ends_at, status, accrued_amount, accrued_pool_days, plan_name)
    VALUES (?, 1, ?, ?, 2, 30, ?, ?, 'active', ?, 30, ?)`)
    .run(id, planId, principal, day(-31) + ' 00:00:00', day(-1) + ' 00:00:00', accrued, planName);
  db._db.prepare(`INSERT INTO plan_daily_returns (investment_id, user_id, day, principal, pool_rate, amount)
    VALUES (?, 1, ?, ?, 0.004, ?) ON CONFLICT(investment_id, day) DO NOTHING`).run(id, day(-2), principal, accrued);
}

await check('$120 profit at 15% → fee 18, net 102, capital 1000 returned', async () => {
  const { env: e4, DB: d4 } = makeEnv();
  await eng.ensureEngine(e4);
  matureInvestment(d4, 200, 1000, 120, 1, 'Starter');
  const settled = await eng.settleMatured(e4);
  eq(settled.length, 1, 'settled plans');
  eq(settled[0].feePct, 15, 'fee pct');
  eq(settled[0].feeAmount, 18, 'fee amount');
  eq(settled[0].netProfit, 102, 'net profit');
  close(capBucket(d4), 1102, 0.001, 'capital balance'); // 120 gross − 18 fee + 1000 principal
  const fee = d4._db.prepare('SELECT * FROM index_funding_fees WHERE investment_id = 200').get();
  eq(fee.fee_amount, 18, 'audit fee');
  eq(fee.net_credited, 102, 'audit net');
  eq(fee.capital, 1000, 'audit capital');
});

await check('second settlement run adds no fee row (idempotent)', async () => {
  const { env: e5, DB: d5 } = makeEnv();
  await eng.ensureEngine(e5);
  matureInvestment(d5, 201, 1000, 120, 1, 'Starter');
  await eng.settleMatured(e5);
  const before = capBucket(d5);
  await eng.settleMatured(e5);
  await eng.settleMatured(e5);
  const n = d5._db.prepare('SELECT COUNT(*) AS n FROM index_funding_fees').get().n;
  eq(n, 1, 'fee rows');
  close(capBucket(d5), before, 1e-9, 'capital unchanged on replay');
});

await check('plan fee 0 waives, plan fee 40 overrides', async () => {
  const { env: e6, DB: d6 } = makeEnv();
  await eng.ensureEngine(e6);
  matureInvestment(d6, 300, 500, 100, 2, 'Waived plan');
  matureInvestment(d6, 301, 500, 100, 3, 'High fee plan');
  await eng.settleMatured(e6);
  const waived = d6._db.prepare('SELECT * FROM index_funding_fees WHERE investment_id = 300').get();
  const high = d6._db.prepare('SELECT * FROM index_funding_fees WHERE investment_id = 301').get();
  eq(waived.fee_amount, 0, 'waived fee');
  eq(waived.net_credited, 100, 'waived net');
  eq(high.fee_pct, 40, 'override pct');
  eq(high.fee_amount, 40, 'override fee');
  eq(high.net_credited, 60, 'override net');
});

await check('auto-reinvest: fee off profit, full principal rolled into the same plan', async () => {
  const { env: e7, DB: d7 } = makeEnv();
  await eng.ensureEngine(e7);
  d7._db.prepare(`UPDATE users SET auto_reinvest = 1, reinvest_slots = 2, reinvest_used = 0 WHERE id = 1`).run();
  matureInvestment(d7, 400, 1000, 100, 1, 'Starter');
  const out = await eng.settleMatured(e7);
  eq(out[0].reinvested, 1, 'reinvested');
  close(capBucket(d7), 85, 0.001, 'capital after fee + reinvest'); // 100 − 15 + 1000 − 1000
  const fresh = d7._db.prepare("SELECT principal, status FROM investments WHERE user_id = 1 AND status = 'active' ORDER BY id DESC").get();
  eq(fresh.principal, 1000, 'reinvested principal');
  const fee = d7._db.prepare('SELECT reinvested, fee_amount FROM index_funding_fees WHERE investment_id = 400').get();
  eq(fee.reinvested, 1, 'audit flagged reinvested');
  eq(fee.fee_amount, 15, 'fee on profit');
});

await check('engineState + /api/invest/engine shape exposes fee and capital source', async () => {
  const state = await eng.engineState(env, 1);
  if (!('capital_source' in state.pool)) throw new Error('pool.capital_source missing');
  if (!('index_funding_fee' in (state.live.plans[0] || {}))) throw new Error('live.plans[].index_funding_fee missing');
  const hist = state.poolHistory[0] || {};
  if (!('capital_source' in hist)) throw new Error('poolHistory[].capital_source missing');
});

/* ---- trade outcomes ------------------------------------------------------ */
const deals = Array.from({ length: 1200 }, (_, i) => ({
  id: i + 1,
  kind: ['trade', 'real_estate', 'loan'][i % 3],
  title: ['Copper lot', 'Container cargo', 'Server batch', 'Diesel cargo', 'Riverside duplex'][i % 5] + ` #${i}`,
  principal: 10000,
  margin_pct: 4,
  settles_at: '2026-12-14 10:00:00'
}));
const outcomes = deals.map((d) => eng.dealOutcome(d, '2026-12-14'));
const wins = outcomes.filter((o) => o.result_status === 'win').length;
const losses = outcomes.filter((o) => o.result_status === 'loss').length;
const flats = outcomes.filter((o) => o.result_status === 'flat').length;

await check('1,200-deal simulation produces real losses near 60/34/6', async () => {
  const wr = wins / outcomes.length;
  if (!(wr > 0.53 && wr < 0.67)) throw new Error(`win rate ${wr.toFixed(3)} outside 0.53–0.67`);
  if (!(losses / outcomes.length > 0.27 && losses / outcomes.length < 0.41)) throw new Error(`loss share ${(losses / outcomes.length).toFixed(3)}`);
  if (flats / outcomes.length > 0.12) throw new Error(`too many flats ${(flats / outcomes.length).toFixed(3)}`);
  console.log(`        (wins ${wins}, losses ${losses}, flats ${flats} — win rate ${(wr * 100).toFixed(1)}%)`);
});

await check('outcomes are deterministic on replay (no Math.random)', async () => {
  const replay = deals.map((d) => eng.dealOutcome(d, '2026-12-14'));
  for (let i = 0; i < outcomes.length; i++) {
    if (outcomes[i].pnl !== replay[i].pnl || outcomes[i].result_status !== replay[i].result_status) {
      throw new Error(`deal ${deals[i].id} changed on replay`);
    }
  }
});

await check('segment + label + signed margin % are descriptive', async () => {
  const segs = new Set(outcomes.map((o) => o.segment));
  for (const s of ['Commodities', 'Logistics', 'Energy', 'Real estate', 'Credit']) {
    if (!segs.has(s)) throw new Error(`missing segment ${s}`);
  }
  const loss = outcomes.find((o) => o.result_status === 'loss');
  if (!(loss.realized_margin_pct < 0)) throw new Error('loss margin should be negative');
  if (!loss.label.includes('#')) throw new Error('label missing deal title');
});

/* ---- a booked losing cycle nets negative --------------------------------- */
await check('a booked losing day closes status=loss with pool 0', async () => {
  const { env: e8, BOOK: b8 } = makeEnv();
  // find a losing outcome for a synthetic deal and settle it through the real path
  let losing = null;
  for (let id = 1; id < 400 && !losing; id++) {
    const d = { id, kind: 'trade', title: 'Copper lot #' + id, principal: 50000, margin_pct: 4, settles_at: '2026-12-14 12:00:00' };
    if (eng.dealOutcome(d, '2026-12-14').result_status === 'loss') losing = d;
  }
  if (!losing) throw new Error('no losing deal found');
  b8._db.prepare(`INSERT INTO deals (id, kind, title, principal, margin_pct, fee, settles_at, status)
    VALUES (?, 'trade', ?, 50000, 4, 50, '2026-12-14 12:00:00', 'active')`).run(losing.id, losing.title);
  const r = await eng.settleDeal(b8, losing.id, 'harness');
  eq(r.ok, true, 'settle ok');
  eq(r.pnl < 0, true, 'signed loss booked');
  const row = b8._db.prepare('SELECT result_status, closed_day, segment, label, realized_margin_pct FROM deals WHERE id = ?').get(losing.id);
  eq(row.result_status, 'loss', 'stored status');
  if (!row.closed_day || !row.segment || !row.label) throw new Error('result labels not stored');
  const closed = await eng.closeCycle(b8, row.closed_day, 'harness');
  eq(closed.ok, true, 'cycle closed');
  eq(closed.run.status, 'loss', 'cycle status');
  eq(closed.run.investor_pool_amt, 0, 'pool on a loss day');
  if (!(closed.run.net_pnl < 0)) throw new Error('net_pnl should be negative');
  // a settled deal is never re-settled
  const again = await eng.settleDeal(b8, losing.id, 'harness');
  eq(again.ok, false, 'second settle refused');
  const n = b8._db.prepare("SELECT COUNT(*) AS n FROM daily_turnup WHERE ref_id = ? AND source != 'fee'").get(losing.id).n;
  eq(n, 1, 'turnup rows for one deal');
  const feeRows = b8._db.prepare("SELECT COUNT(*) AS n FROM daily_turnup WHERE ref_id = ? AND source = 'fee'").get(losing.id).n;
  eq(feeRows, 1, 'fee turnup row');
});

/* ---- worker module still exports a fetch handler ------------------------- */
await check('worker bundle still exports the fetch handler', async () => {
  if (typeof worker.fetch !== 'function') throw new Error('default export has no fetch');
});

console.log(`\n${fail ? 'FAILED' : 'ALL PASS'} — ${pass} passed, ${fail} failed`);
if (fail) {
  console.log(failures.map((f) => '  · ' + f).join('\n'));
  process.exit(1);
}
