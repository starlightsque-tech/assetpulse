#!/usr/bin/env node
/**
 * Assetpulse — v2 recalculation of already-credited daily returns at the
 * admin plan rate, against the LIVE Postgres database (Supabase via the
 * Worker/Hyperdrive SQL proxy).
 *
 * The v1 tool talked to D1 (assetpulse_database). Production has used the
 * Hyperdrive Postgres database since 2026-11-29 (hardenEnv swaps env.DB when
 * DATABASE_URL is set), so v1 inspected a stale legacy mirror and reported $0.
 *
 *   SQL_PROXY_URL=https://... SQL_PROXY_KEY=... node tools/recalc-plan-rates-v2.mjs preflight
 *   SQL_PROXY_URL=https://... SQL_PROXY_KEY=... node tools/recalc-plan-rates-v2.mjs run
 *   SQL_PROXY_URL=https://... SQL_PROXY_KEY=... node tools/recalc-plan-rates-v2.mjs verify
 *   SQL_PROXY_URL=https://... SQL_PROXY_KEY=... node tools/recalc-plan-rates-v2.mjs backup
 *
 * Formula (identical to distributeDay()):
 *   amount = round2(principal * investor_pool_daily.pool_rate * plans.daily_rate / 100)
 *
 * Scope: investments with status='active' (running, and matured-but-unsettled).
 * Completed+settled plans are never touched. Rows are stamped v2 and are
 * re-evaluated whenever the stored amount differs from the formula, so a
 * previous bad stamp cannot hide a row.
 */
import fs from 'node:fs';
import path from 'node:path';

const RUN_ID = process.env.RECALC_RUN_ID || 'plan-rate-recalc-v2-20261209';
const PROXY = process.env.SQL_PROXY_URL || 'https://ap-sql-probe.assetpulse.workers.dev/__probe';
const KEY = process.env.SQL_PROXY_KEY;
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const BACKUP_ROOT = process.env.RECALC_BACKUP_DIR || '/home/user/assetpulse-backup';
const argv = process.argv.slice(2);
const mode = argv.find((a) => !a.startsWith('-')) || 'preflight';

const money = (n) => Math.round((Number(n) || 0) * 100) / 100;
const fmt = (n) => `$${(Number(n) || 0).toFixed(2)}`;

async function sql(query, params = [], m = 'all') {
  if (!KEY) throw new Error('set SQL_PROXY_KEY (and SQL_PROXY_URL)');
  const r = await fetch(PROXY, {
    method: 'POST',
    headers: { 'x-probe-key': KEY, 'content-type': 'application/json' },
    body: JSON.stringify({ sql: query, params, mode: m })
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.ok) throw new Error(j.error || `proxy ${r.status}`);
  return j.result;
}
const rows = async (q, p) => (await sql(q, p, 'all')).results || [];
const exec = (q) => sql(q, [], 'exec');

const FORMULA = `ROUND(i.principal * COALESCE(d.pool_rate, r.pool_rate) * (COALESCE(p.daily_rate, i.daily_rate, 0) / 100.0), 2)`;
const MISMATCH = `ABS(r.amount - (${FORMULA})) > 0.005`;
const SCOPE = `i.status = 'active' AND COALESCE(p.daily_rate, i.daily_rate, 0) > 0`;

async function ensureSchema() {
  await exec(`CREATE TABLE IF NOT EXISTS plan_rate_recalc_audit (
    id BIGSERIAL PRIMARY KEY, run_id TEXT NOT NULL, return_id BIGINT NOT NULL,
    investment_id BIGINT NOT NULL, user_id BIGINT NOT NULL, plan_id BIGINT,
    plan_name TEXT, day TEXT NOT NULL, rate_old DOUBLE PRECISION, rate_new DOUBLE PRECISION,
    pool_rate DOUBLE PRECISION, old_amount DOUBLE PRECISION NOT NULL,
    new_amount DOUBLE PRECISION NOT NULL, delta DOUBLE PRECISION NOT NULL,
    created_at TEXT NOT NULL DEFAULT (to_char(now() at time zone 'utc','YYYY-MM-DD HH24:MI:SS')),
    UNIQUE(run_id, return_id))`);
  await exec(`CREATE TABLE IF NOT EXISTS plan_rate_recalc_runs (
    id TEXT PRIMARY KEY, status TEXT NOT NULL,
    started_at TEXT NOT NULL DEFAULT (to_char(now() at time zone 'utc','YYYY-MM-DD HH24:MI:SS')),
    finished_at TEXT, stats_json TEXT, note TEXT)`);
  await exec(`ALTER TABLE plan_daily_returns ADD COLUMN IF NOT EXISTS rate_recalc_at TEXT`);
  await exec(`ALTER TABLE plan_daily_returns ADD COLUMN IF NOT EXISTS rate_recalc_version TEXT`);
}

async function backup() {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const dir = path.join(BACKUP_ROOT, stamp);
  fs.mkdirSync(dir, { recursive: true });
  const tables = ['plans', 'investments', 'plan_daily_returns', 'investor_pool_daily', 'users', 'ledger', 'payout_settlements', 'settings'];
  for (const table of tables) {
    const data = await rows(`SELECT * FROM ${table}`);
    fs.writeFileSync(path.join(dir, `${table}.json`), JSON.stringify(data, null, 1));
    console.log(`  ${table}: ${data.length} rows`);
  }
  fs.writeFileSync(path.join(dir, 'MANIFEST.json'), JSON.stringify({
    run_id: RUN_ID, created_at: new Date().toISOString(), database: 'postgres (supabase via pgbouncer + postgres.js)', mode: 'pg'
  }, null, 2));
  console.log(`backup → ${dir}`);
  return dir;
}

async function preflight() {
  const perPlan = await rows(`
    SELECT COALESCE(p.name, i.plan_name, 'Plan #' || i.plan_id) AS plan,
           COUNT(DISTINCT i.id) AS investments, COUNT(*) AS days,
           ROUND(SUM(r.amount),2) AS old_total,
           ROUND(SUM(${FORMULA}),2) AS new_total,
           ROUND(SUM(${FORMULA}) - SUM(r.amount),2) AS delta
      FROM plan_daily_returns r
      JOIN investments i ON i.id = r.investment_id
      LEFT JOIN plans p ON p.id = i.plan_id
      LEFT JOIN investor_pool_daily d ON d.day = r.day
     WHERE ${SCOPE} AND ${MISMATCH}
     GROUP BY 1 ORDER BY 1`);
  console.log('\nplan                         inv   days      old total       new total        delta');
  let o = 0, n = 0;
  for (const r of perPlan) {
    o += Number(r.old_total) || 0; n += Number(r.new_total) || 0;
    console.log(`${String(r.plan).padEnd(26)} ${String(r.investments).padStart(4)} ${String(r.days).padStart(6)}  ${fmt(r.old_total).padStart(14)}  ${fmt(r.new_total).padStart(14)}  ${fmt(r.delta).padStart(12)}`);
  }
  console.log(`${'TOTAL'.padEnd(26)} ${''.padStart(4)} ${''.padStart(6)}  ${fmt(o).padStart(14)}  ${fmt(n).padStart(14)}  ${fmt(n - o).padStart(12)}`);
  return perPlan;
}

async function run() {
  await ensureSchema();
  const guard = await rows(`SELECT * FROM plan_rate_recalc_runs WHERE id = $1`, [RUN_ID]);
  if (guard[0] && guard[0].status === 'completed') {
    console.log(`note: ${RUN_ID} already completed; re-evaluating any row whose stored amount differs from the formula.`);
  }
  const dir = await backup();
  await exec(`INSERT INTO plan_rate_recalc_runs (id,status,note) VALUES ('${RUN_ID}','running','v2 Postgres recalculation of plan daily returns')
              ON CONFLICT (id) DO UPDATE SET status='running', finished_at=NULL`);

  const tx = `
BEGIN;
INSERT INTO plan_rate_recalc_audit
  (run_id, return_id, investment_id, user_id, plan_id, plan_name, day,
   rate_old, rate_new, pool_rate, old_amount, new_amount, delta)
SELECT '${RUN_ID}', r.id, r.investment_id, r.user_id, i.plan_id,
       COALESCE(i.plan_name, p.name), r.day,
       ROUND((r.amount / NULLIF(i.principal * COALESCE(d.pool_rate, r.pool_rate) / 100.0, 0))::numeric, 4),
       COALESCE(p.daily_rate, i.daily_rate, 0),
       COALESCE(d.pool_rate, r.pool_rate), r.amount,
       ${FORMULA}, ROUND(${FORMULA} - r.amount, 2)
  FROM plan_daily_returns r
  JOIN investments i ON i.id = r.investment_id
  LEFT JOIN plans p ON p.id = i.plan_id
  LEFT JOIN investor_pool_daily d ON d.day = r.day
 WHERE ${SCOPE} AND ${MISMATCH}
ON CONFLICT (run_id, return_id) DO NOTHING;

UPDATE plan_daily_returns r
   SET amount = a.new_amount,
       rate_recalc_at = to_char(now() at time zone 'utc','YYYY-MM-DD HH24:MI:SS'),
       rate_recalc_version = 'v2'
  FROM plan_rate_recalc_audit a
 WHERE a.run_id = '${RUN_ID}' AND a.return_id = r.id;

UPDATE investments i
   SET accrued_amount = COALESCE((SELECT ROUND(SUM(r.amount),2) FROM plan_daily_returns r WHERE r.investment_id = i.id), 0),
       accrued_pool_days = (SELECT COUNT(*) FROM plan_daily_returns r WHERE r.investment_id = i.id)
 WHERE i.status = 'active';

UPDATE investor_pool_daily d
   SET paid_amount = COALESCE((SELECT ROUND(SUM(r.amount),2) FROM plan_daily_returns r WHERE r.day = d.day), 0),
       remainder = GREATEST(0, d.investor_pool - COALESCE((SELECT ROUND(SUM(r.amount),2) FROM plan_daily_returns r WHERE r.day = d.day), 0))
 WHERE d.day IN (SELECT DISTINCT day FROM plan_rate_recalc_audit WHERE run_id = '${RUN_ID}');

UPDATE plan_rate_recalc_runs
   SET status='completed', finished_at=to_char(now() at time zone 'utc','YYYY-MM-DD HH24:MI:SS'),
       stats_json=(SELECT json_build_object('days', COUNT(*), 'old', ROUND(SUM(old_amount),2),
                    'new', ROUND(SUM(new_amount),2), 'delta', ROUND(SUM(delta),2))::text
                     FROM plan_rate_recalc_audit WHERE run_id = '${RUN_ID}')
 WHERE id = '${RUN_ID}';
COMMIT;`;
  await exec(tx);
  console.log(`run ${RUN_ID} applied. backup: ${dir}`);
  const audit = await rows(`SELECT * FROM plan_rate_recalc_audit WHERE run_id = $1 ORDER BY investment_id, day`, [RUN_ID]);
  const csv = ['investment_id,user_id,plan,day,pool_rate,rate_old,rate_new,old_amount,new_amount,delta']
    .concat(audit.map((a) => [a.investment_id, a.user_id, a.plan_name, a.day, a.pool_rate, a.rate_old, a.rate_new, a.old_amount, a.new_amount, a.delta].join(',')))
    .join('\n');
  const csvPath = path.join(dir, 'plan-rate-recalc-v2-audit.csv');
  fs.writeFileSync(csvPath, csv);
  const repoCsv = path.join(ROOT, 'work', 'plan-rate-recalc-v2-audit-2026-12-09.csv');
  fs.mkdirSync(path.dirname(repoCsv), { recursive: true });
  fs.writeFileSync(repoCsv, csv);
  console.log(`audit → ${csvPath} (${audit.length} rows)`);
}

async function verify() {
  console.log('\n=== verification (live Postgres) ===');
  const mismatched = await rows(`
    SELECT i.id, i.user_id, i.status,
           COALESCE(i.accrued_amount,0) AS accrued,
           COALESCE((SELECT ROUND(SUM(r.amount),2) FROM plan_daily_returns r WHERE r.investment_id=i.id),0) AS returns_sum,
           (SELECT COUNT(*) FROM plan_daily_returns r WHERE r.investment_id=i.id) AS days
      FROM investments i
     WHERE i.status = 'active'`);
  const bad = mismatched.filter((m) => Math.abs(Number(m.accrued) - Number(m.returns_sum)) > 0.01);
  console.log(`active investments where accrued ≠ Σ daily returns: ${bad.length}`);
  for (const m of bad) console.log(`  inv #${m.id} user ${m.user_id}: accrued ${m.accrued} vs returns ${m.returns_sum}`);

  const remaining = await rows(`
    SELECT COUNT(*) AS n FROM plan_daily_returns r
      JOIN investments i ON i.id=r.investment_id
      LEFT JOIN plans p ON p.id=i.plan_id
      LEFT JOIN investor_pool_daily d ON d.day=r.day
     WHERE ${SCOPE} AND ${MISMATCH}`);
  console.log(`rows still differing from formula: ${remaining[0]?.n ?? 0}`);

  const poolMismatch = await rows(`
    SELECT d.day, d.paid_amount,
           COALESCE((SELECT ROUND(SUM(r.amount),2) FROM plan_daily_returns r WHERE r.day=d.day),0) AS returns_sum
      FROM investor_pool_daily d
     WHERE ABS(d.paid_amount - COALESCE((SELECT ROUND(SUM(r.amount),2) FROM plan_daily_returns r WHERE r.day=d.day),0)) > 0.01
     ORDER BY d.day DESC`);
  console.log(`pool days where paid_amount ≠ Σ daily returns: ${poolMismatch.length}`);

  const perUser = await rows(`SELECT user_id, ROUND(SUM(delta),2) AS delta, COUNT(*) AS days FROM plan_rate_recalc_audit WHERE run_id=$1 GROUP BY user_id ORDER BY user_id`, [RUN_ID]);
  console.log('\nuser balance/accrual deltas (v2):');
  let total = 0;
  for (const u of perUser) { total += Number(u.delta) || 0; console.log(`  user ${u.user_id}: ${fmt(u.delta)} over ${u.days} day(s)`); }
  console.log(`  TOTAL: ${fmt(total)}`);

  const admin = await rows(`
    SELECT COALESCE(p.name, i.plan_name) AS plan, COUNT(DISTINCT i.id) AS plans,
           ROUND(SUM(i.principal),2) AS principal, ROUND(SUM(r.amount),2) AS returns
      FROM plan_daily_returns r JOIN investments i ON i.id=r.investment_id
      LEFT JOIN plans p ON p.id=i.plan_id
     WHERE r.day = '2026-12-07' GROUP BY 1 ORDER BY 1`);
  console.log('\n2026-12-07 admin plan breakdown (live):');
  for (const a of admin) console.log(`  ${String(a.plan).padEnd(10)} ${a.plans} plan(s)  principal ${fmt(a.principal)}  daily return ${fmt(a.returns)}`);

  const example = await rows(`
    SELECT r.day, r.pool_rate, r.amount, ROUND(i.principal * r.pool_rate * p.daily_rate/100.0,2) AS formula,
           i.id, i.principal, p.daily_rate
      FROM plan_daily_returns r JOIN investments i ON i.id=r.investment_id
      JOIN plans p ON p.id=i.plan_id
     WHERE i.id = 28 ORDER BY r.day`);
  console.log('\nexample plan #28 (Growth, $1,000, 7% daily):');
  let sum = 0;
  for (const e of example) { sum += Number(e.amount) || 0; console.log(`  ${e.day}  pool ${e.pool_rate}%  ${fmt(e.amount)}  (formula ${fmt(e.formula)})`); }
  console.log(`  six-day total: ${fmt(sum)}`);
}
(async () => {
  if (mode === 'backup') { await ensureSchema(); await backup(); }
  else if (mode === 'preflight') { await ensureSchema(); await preflight(); }
  else if (mode === 'run') await run();
  else if (mode === 'verify') await verify();
  else console.log('modes: backup | preflight | run | verify');
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
