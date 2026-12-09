#!/usr/bin/env node
/**
 * Local regression test for tools/recalc-plan-rates.mjs.
 * Builds a throw-away SQLite replica of the D1 schema it touches, seeds stale
 * active investments (old default multipliers), a completed investment, and
 * runs preflight → run → run again → verify. Asserts:
 *   - active days are recomputed with the admin plans.daily_rate
 *   - accrued_amount is reconciled to Σ daily returns
 *   - a second run changes nothing (idempotent) and is refused as completed
 *   - completed investments are never touched
 */
import { DatabaseSync } from 'node:sqlite';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import assert from 'node:assert';

const DB = '/tmp/recalc-test.sqlite';
fs.rmSync(DB, { force: true });
const db = new DatabaseSync(DB);
db.exec(`
CREATE TABLE plans (id INTEGER PRIMARY KEY, name TEXT, daily_rate REAL, duration_days INTEGER, payout_multiplier_bp INTEGER DEFAULT 10000);
CREATE TABLE users (id INTEGER PRIMARY KEY, full_name TEXT);
CREATE TABLE investments (id INTEGER PRIMARY KEY, user_id INTEGER, plan_id INTEGER, principal REAL NOT NULL,
  daily_rate REAL, duration_days INTEGER, started_at TEXT, ends_at TEXT, status TEXT,
  accrued_amount REAL DEFAULT 0, accrued_pool_days INTEGER DEFAULT 0, plan_name TEXT);
CREATE TABLE plan_daily_returns (id INTEGER PRIMARY KEY AUTOINCREMENT, investment_id INTEGER, user_id INTEGER,
  day TEXT, principal REAL, pool_rate REAL, amount REAL, created_at TEXT DEFAULT (datetime('now')));
CREATE TABLE investor_pool_daily (day TEXT PRIMARY KEY, pool_rate REAL, investor_pool REAL, active_capital REAL);
CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT);
CREATE TABLE payout_settlements (id INTEGER PRIMARY KEY AUTOINCREMENT, investment_id INTEGER, user_id INTEGER, returns_sum REAL);
CREATE TABLE ledger (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER, bucket TEXT, kind TEXT, amount REAL);
INSERT INTO plans (id,name,daily_rate,duration_days,payout_multiplier_bp) VALUES
 (1,'Starter',3,7,10000),(2,'Growth',7,7,10000);
INSERT INTO users (id,full_name) VALUES (1,'A'),(2,'B'),(3,'C');
INSERT INTO settings (key,value) VALUES ('pool_max_daily_rate','0');
INSERT INTO investor_pool_daily (day,pool_rate,investor_pool,active_capital) VALUES
 ('2026-12-05',0.04,400,10000),('2026-12-06',0.05,500,10000),('2026-12-07',0.06,600,10000);
`);
// active Starter with stale 1.5% snapshot, 3 credited days
db.exec(`INSERT INTO investments (id,user_id,plan_id,principal,daily_rate,duration_days,started_at,ends_at,status,accrued_amount,accrued_pool_days)
 VALUES (1,1,1,1000,1.5,7,'2026-12-05','2027-01-05','active',0,3)`);
for (const [day, r] of [['2026-12-05',0.04],['2026-12-06',0.05],['2026-12-07',0.06]]) {
  db.prepare(`INSERT INTO plan_daily_returns (investment_id,user_id,day,principal,pool_rate,amount) VALUES (1,1,?,?,?,?)`)
    .run(day, 1000, r, Math.round(1000 * r * 1.5 / 100 * 100) / 100);
}
db.exec(`UPDATE investments SET accrued_amount = (SELECT SUM(amount) FROM plan_daily_returns WHERE investment_id=1) WHERE id=1`);
// active Growth with correct-ish 7% but stale pool rate row → still recalculated
db.exec(`INSERT INTO investments (id,user_id,plan_id,principal,daily_rate,duration_days,started_at,ends_at,status,accrued_amount,accrued_pool_days)
 VALUES (2,2,2,2500,7,7,'2026-12-06','2027-01-06','active',0,2)`);
for (const [day, r] of [['2026-12-06',0.05],['2026-12-07',0.06]]) {
  db.prepare(`INSERT INTO plan_daily_returns (investment_id,user_id,day,principal,pool_rate,amount) VALUES (2,2,?,?,?,?)`)
    .run(day, 2500, r, Math.round(2500 * r * 0.025 * 100) / 100);
}
db.exec(`UPDATE investments SET accrued_amount = (SELECT SUM(amount) FROM plan_daily_returns WHERE investment_id=2) WHERE id=2`);
// completed investment that must never be touched
db.exec(`INSERT INTO investments (id,user_id,plan_id,principal,daily_rate,duration_days,started_at,ends_at,status,accrued_amount,accrued_pool_days,plan_name)
 VALUES (3,3,1,500,1.5,7,'2026-11-01','2026-11-08','completed',12.34,7,'Starter')`);
for (let d = 5; d <= 11; d++) {
  db.prepare(`INSERT INTO plan_daily_returns (investment_id,user_id,day,principal,pool_rate,amount) VALUES (3,3,?,?,?,?)`)
    .run(`2026-11-0${d}`, 500, 0.04, d === 11 ? 1.78 : 1.76);
}
db.exec(`INSERT INTO payout_settlements (investment_id,user_id,returns_sum) VALUES (3,3,12.34)`);
db.close();

const out = (args) => execFileSync('node', ['tools/recalc-plan-rates.mjs', ...args, '--sqlite', DB, '--batch', '2'],
  { cwd: '/home/user/assetpulse', encoding: 'utf8', env: { ...process.env, RECALC_BACKUP_DIR: '/tmp/recalc-backup' } });
const q = (sql) => { const d = new DatabaseSync(DB); const r = JSON.parse(JSON.stringify(d.prepare(sql).all())); d.close(); return r; };

console.log('--- preflight'); console.log(out(['preflight']).split('\n').filter(l => /plan|Starter|Growth|TOTAL/.test(l)).join('\n'));
const pre = q(`SELECT id, ROUND(amount,2) a FROM plan_daily_returns ORDER BY id`);
console.log('--- run'); console.log(out(['run']).split('\n').filter(l => /inv #|batch|verification|accrued|completed|TOTAL|Starter|Growth|users affected|still holding/.test(l)).join('\n'));

const rows = q(`SELECT investment_id, day, ROUND(amount,2) amount, rate_recalc_at FROM plan_daily_returns ORDER BY investment_id, day`);
const inv1 = rows.filter(r => r.investment_id === 1);
const inv2 = rows.filter(r => r.investment_id === 2);
// Starter 3%: 1000*0.04*0.03=1.20, 1000*0.05*0.03=1.50, 1000*0.06*0.03=1.80
assert.deepStrictEqual(inv1.map(r => r.amount), [1.2, 1.5, 1.8], 'starter amounts');
// Growth 7%: 2500*0.05*0.07=8.75, 2500*0.06*0.07=10.50
assert.deepStrictEqual(inv2.map(r => r.amount), [8.75, 10.5], 'growth amounts');
assert.ok(rows.filter(r => r.investment_id !== 3).every(r => r.rate_recalc_at), 'every processed day stamped');
assert.ok(rows.filter(r => r.investment_id === 3).every(r => !r.rate_recalc_at), 'completed days never stamped');

const acc = q(`SELECT id, ROUND(accrued_amount,2) a, accrued_pool_days d FROM investments ORDER BY id`);
assert.deepStrictEqual(acc[0], { id: 1, a: 4.5, d: 3 }, 'inv1 accrued reconciled');
assert.deepStrictEqual(acc[1], { id: 2, a: 19.25, d: 2 }, 'inv2 accrued reconciled');
assert.deepStrictEqual(acc[2], { id: 3, a: 12.34, d: 7 }, 'completed investment untouched');

const audit = q(`SELECT COUNT(*) n, ROUND(SUM(delta),2) d FROM plan_rate_recalc_audit`);
assert.strictEqual(audit[0].n, 5, 'audit rows = days');
assert.strictEqual(audit[0].d, 14.62, 'audit delta total');

console.log('--- second run (must be refused / no-op)');
const snapshot = () => q(`SELECT id, ROUND(amount,2) a, rate_recalc_at FROM plan_daily_returns ORDER BY id`);
const before = snapshot();
const auditBefore = q(`SELECT COUNT(*) n FROM plan_rate_recalc_audit`)[0].n;
const two = out(['run']);
assert.ok(/already completed/.test(two), 'second run refused');
assert.deepStrictEqual(snapshot(), before, 'nothing changed on rerun');
assert.strictEqual(q(`SELECT COUNT(*) n FROM plan_rate_recalc_audit`)[0].n, auditBefore, 'no duplicate audit rows');

const deepDiff = q(`SELECT COUNT(*) n FROM investments i WHERE ABS(i.accrued_amount - (SELECT COALESCE(SUM(r.amount),0) FROM plan_daily_returns r WHERE r.investment_id=i.id)) > 0.01`);
assert.strictEqual(deepDiff[0].n, 0, 'accrued == sum of returns everywhere');
const touchedCompleted = q(`SELECT COUNT(*) n FROM plan_rate_recalc_audit a JOIN investments i ON i.id=a.investment_id WHERE i.status<>'active'`);
assert.strictEqual(touchedCompleted[0].n, 0, 'no completed plan in audit');

console.log('\nPASS — all recalc invariants hold');
