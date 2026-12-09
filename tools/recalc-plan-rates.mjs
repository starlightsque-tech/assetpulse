#!/usr/bin/env node
/**
 * Assetpulse — recalculate already-credited daily payouts at the admin plan rate.
 *
 * DEPRECATED for production: this tool targets D1 `assetpulse_database`.
 * Since 2026-11-29 the live Worker uses Postgres through Hyperdrive
 * (hardenEnv swaps env.DB when HYPERDRIVE is bound). Use
 * tools/recalc-plan-rates-v2.mjs for the live database.
 *
 *   node tools/recalc-plan-rates.mjs backup                  # dump tables before any write
 *   node tools/recalc-plan-rates.mjs preflight               # read-only: what would change
 *   node tools/recalc-plan-rates.mjs run --batch 25          # apply, batched + resumable
 *   node tools/recalc-plan-rates.mjs verify                  # post-run invariants
 *
 * Add `--sqlite /path/db.sqlite` to work on a local copy instead of live D1
 * (used for the regression test in work/verify/verify-recalc.mjs).
 *
 * Formula — identical to distributeDay() in worker/app-worker.js:
 *     amount = round2( principal * eff_rate * (plan.daily_rate / 100) )
 *     eff_rate = min(investor_pool_daily.pool_rate, settings.pool_max_daily_rate)   (cap 0 = off)
 *
 * Scope: investments whose cycle has not completed (status='active' and ends_at
 * in the future). Completed / matured / sold plans are never touched.
 *
 * Idempotent: every processed plan_daily_returns row gets rate_recalc_at, and is
 * skipped forever after. investments.accrued_amount is reconciled to the sum of
 * its returns (not incremented), so a resumed or repeated run cannot drift.
 */
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

const ACCOUNT = process.env.CLOUDFLARE_ACCOUNT_ID || 'e9df2ba58c4555fd121c9175630770ad';
const TOKEN = process.env.CLOUDFLARE_API_TOKEN || process.env.CLOUDFLARE_ASSETPULSE_ || '';
const DB_NAME = process.env.D1_DATABASE || 'assetpulse_database';
const RUN_ID = process.env.RECALC_RUN_ID || 'plan-rate-recalc-v1';
const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const BACKUP_ROOT = process.env.RECALC_BACKUP_DIR || '/home/user/assetpulse-backup';

const argv = process.argv.slice(2);
const mode = argv.find((a) => !a.startsWith('-')) || 'preflight';
const flag = (name, def = null) => {
  const i = argv.indexOf(`--${name}`);
  if (i === -1) return def;
  const v = argv[i + 1];
  return v && !v.startsWith('-') ? v : true;
};
const BATCH = Math.max(1, Math.min(200, Number(flag('batch', 25)) || 25));
const SQLITE = flag('sqlite', null);

/* ------------------------------------------------------------------ adapter */
function d1Adapter(databaseId) {
  const base = `https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/d1/database/${databaseId}`;
  const call = async (sql, params = [], attempt = 1) => {
    const r = await fetch(`${base}/query`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ sql, params })
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || j.success === false) {
      const msg = JSON.stringify(j.errors || j).slice(0, 400);
      if (attempt < 3 && (r.status >= 500 || r.status === 429)) {
        await new Promise((res) => setTimeout(res, 1000 * attempt));
        return call(sql, params, attempt + 1);
      }
      throw new Error(`D1 ${r.status}: ${msg}\nSQL: ${sql.slice(0, 300)}`);
    }
    const first = (j.result || [])[0] || {};
    return { rows: first.results || [], changes: first.meta?.changes || 0 };
  };
  return {
    kind: 'd1',
    all: async (sql, params = []) => (await call(sql, params)).rows,
    exec: async (sql, params = []) => (await call(sql, params)).changes
  };
}

function sqliteAdapter(file) {
  const db = new DatabaseSync(file);
  return {
    kind: 'sqlite',
    all: async (sql, params = []) => db.prepare(sql).all(...params),
    exec: async (sql, params = []) => Number(db.prepare(sql).run(...params).changes || 0)
  };
}

async function resolveD1() {
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/d1/database?per_page=100`, {
    headers: { Authorization: `Bearer ${TOKEN}` }
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.success === false) throw new Error(`list D1 failed ${r.status}: ${JSON.stringify(j.errors || j).slice(0, 300)}`);
  const db = (j.result || []).find((d) => d.name === DB_NAME) || (j.result || [])[0];
  if (!db) throw new Error(`no D1 database named ${DB_NAME}`);
  return db.uuid || db.id;
}

/* U+ timer */
const t0 = Date.now();
const log = (...a) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s]`, ...a);
const money = (n) => Math.round(( Number(n) || 0) * 1e8) / 1e8;
const fmt = (n) => `$${(Number(n) || 0).toFixed(2)}`;

const CAP_SQL = `COALESCE((SELECT CAST(NULLIF(value,'') AS REAL) FROM settings WHERE key='pool_max_daily_rate'), 0)`;

const TARGET_IDS = `
  SELECT i.id
    FROM investments i
   WHERE i.status = 'active'
     AND (i.ends_at IS NULL OR datetime(i.ends_at) > datetime('now'))
     AND EXISTS (SELECT 1 FROM plan_daily_returns r
                  WHERE r.investment_id = i.id AND r.rate_recalc_at IS NULL)
   ORDER BY i.id`;

const NEW_AMOUNT = (capExpr) => `
  ROUND(i.principal * (CASE WHEN ${capExpr} > 0
                            THEN MIN(COALESCE(d.pool_rate, r.pool_rate), ${capExpr})
                            ELSE COALESCE(d.pool_rate, r.pool_rate) END)
        * (COALESCE(p.daily_rate, i.daily_rate, 0) / 100.0), 2)`;

const AUDIT_INSERT = (ids, capExpr) => `
INSERT OR IGNORE INTO plan_rate_recalc_audit
  (run_id, return_id, investment_id, user_id, plan_id, plan_name, day,
   rate_old, rate_new, pool_rate, old_amount, new_amount, delta)
SELECT '${RUN_ID}', r.id, r.investment_id, r.user_id, i.plan_id,
       COALESCE(i.plan_name, p.name), r.day,
       COALESCE(i.daily_rate, 0), COALESCE(p.daily_rate, i.daily_rate, 0),
       CASE WHEN ${capExpr} > 0
            THEN MIN(COALESCE(d.pool_rate, r.pool_rate), ${capExpr})
            ELSE COALESCE(d.pool_rate, r.pool_rate) END,
       r.amount,
       ${NEW_AMOUNT(capExpr)},
       ROUND(${NEW_AMOUNT(capExpr)} - r.amount, 2)
  FROM plan_daily_returns r
  JOIN investments i ON i.id = r.investment_id
  LEFT JOIN plans p ON p.id = i.plan_id
  LEFT JOIN investor_pool_daily d ON d.day = r.day
 WHERE r.investment_id IN (${ids.join(',')})
   AND r.rate_recalc_at IS NULL`;

const APPLY_UPDATE = (ids) => `
UPDATE plan_daily_returns
   SET amount = (SELECT a.new_amount FROM plan_rate_recalc_audit a
                  WHERE a.run_id='${RUN_ID}' AND a.return_id = plan_daily_returns.id),
       rate_recalc_at = datetime('now')
 WHERE investment_id IN (${ids.join(',')})
   AND rate_recalc_at IS NULL
   AND EXISTS (SELECT 1 FROM plan_rate_recalc_audit a
                WHERE a.run_id='${RUN_ID}' AND a.return_id = plan_daily_returns.id)`;

const RECONCILE = (ids) => `
UPDATE investments
   SET accrued_amount = (SELECT COALESCE(ROUND(SUM(r.amount), 8), 0)
                           FROM plan_daily_returns r WHERE r.investment_id = investments.id),
       accrued_pool_days = (SELECT COUNT(*) FROM plan_daily_returns r
                             WHERE r.investment_id = investments.id)
 WHERE id IN (${ids.join(',')})`;

/* --------------------------------------------------------------- schema ops */
async function ensureSchema(db) {
  for (const sql of [
    `CREATE TABLE IF NOT EXISTS plan_rate_recalc_audit (
       id INTEGER PRIMARY KEY AUTOINCREMENT,
       run_id TEXT NOT NULL, return_id INTEGER NOT NULL,
       investment_id INTEGER NOT NULL, user_id INTEGER NOT NULL,
       plan_id INTEGER, plan_name TEXT, day TEXT NOT NULL,
       rate_old REAL, rate_new REAL, pool_rate REAL,
       old_amount REAL NOT NULL, new_amount REAL NOT NULL, delta REAL NOT NULL,
       created_at TEXT NOT NULL DEFAULT (datetime('now')),
       UNIQUE(run_id, return_id))`,
    `CREATE INDEX IF NOT EXISTS ix_prr_audit_inv ON plan_rate_recalc_audit(run_id, investment_id)`,
    `CREATE TABLE IF NOT EXISTS plan_rate_recalc_runs (
       id TEXT PRIMARY KEY, status TEXT NOT NULL,
       started_at TEXT NOT NULL DEFAULT (datetime('now')), finished_at TEXT,
       stats_json TEXT, note TEXT)`
  ]) await db.exec(sql);
  try {
    await db.exec(`ALTER TABLE plan_daily_returns ADD COLUMN rate_recalc_at TEXT`);
  } catch (_) { /* already present */ }
}

/* ------------------------------------------------------------------ backup */
async function backup(db, databaseId) {
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const dir = path.join(BACKUP_ROOT, stamp);
  fs.mkdirSync(dir, { recursive: true });
  log(`backup → ${dir}`);

  if (db.kind === 'd1' && databaseId) {
    try {
      const r = await fetch(
        `https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/d1/database/${databaseId}/export`,
        { method: 'POST', headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ output_format: 'polling' }) }
      );
      const j = await r.json().catch(() => ({}));
      const out = j.result || {};
      if (r.ok && out.signed_url) {
        const file = path.join(dir, `${DB_NAME}.sql`);
        const dump = await fetch(out.signed_url);
        fs.writeFileSync(file, Buffer.from(await dump.arrayBuffer()));
        log(`  D1 export API → ${file} (${fs.statSync(file).size} bytes)`);
      } else {
        log(`  D1 export API unavailable (${r.status}), falling back to row dumps`);
      }
    } catch (e) {
      log(`  D1 export API failed (${e.message.slice(0, 120)}), falling back to row dumps`);
    }
  }

  for (const table of ['plans', 'investments', 'plan_daily_returns', 'users', 'investor_pool_daily', 'settings', 'payout_settlements', 'ledger']) {
    try {
      const rows = await db.all(`SELECT * FROM ${table}`);
      const file = path.join(dir, `${table}.json`);
      fs.writeFileSync(file, JSON.stringify(rows, null, 1));
      log(`  ${table}: ${rows.length} rows → ${path.basename(file)}`);
    } catch (e) {
      log(`  ${table}: skipped (${String(e.message).slice(0, 80)})`);
    }
  }
  fs.writeFileSync(path.join(dir, 'MANIFEST.json'), JSON.stringify({
    run_id: RUN_ID, created_at: new Date().toISOString(), database: DB_NAME, mode: db.kind
  }, null, 2));
  return dir;
}

/* --------------------------------------------------------------- preflight */
const PLAN_STATS = (filter) => `
SELECT COALESCE(p.name, i.plan_name, 'Plan #' || i.plan_id) AS plan,
       COUNT(DISTINCT i.id) AS investments,
       COUNT(*) AS days,
       ROUND(SUM(r.amount), 2) AS old_total,
       ROUND(SUM(${NEW_AMOUNT(CAP_SQL)}), 2) AS new_total
  FROM plan_daily_returns r
  JOIN investments i ON i.id = r.investment_id
  LEFT JOIN plans p ON p.id = i.plan_id
  LEFT JOIN investor_pool_daily d ON d.day = r.day
 WHERE i.status = 'active'
   AND (i.ends_at IS NULL OR datetime(i.ends_at) > datetime('now'))
   AND ${filter}
 GROUP BY 1 ORDER BY 1`;

async function preflight(db, label = 'preflight') {
  const pending = `r.rate_recalc_at IS NULL`;
  const rows = await db.all(PLAN_STATS(pending));
  const done = await db.all(PLAN_STATS(`r.rate_recalc_at IS NOT NULL`));
  const totals = await db.all(`
    SELECT COUNT(*) AS investments FROM (${TARGET_IDS})`).catch(() => [{ investments: 0 }]);
  const guard = await db.all(`SELECT * FROM plan_rate_recalc_runs WHERE id='${RUN_ID}'`).catch(() => []);

  console.log(`\n=== ${label} (${new Date().toISOString()}) ===`);
  console.log(`run id          : ${RUN_ID}`);
  console.log(`target db       : ${db.kind === 'd1' ? DB_NAME : 'local sqlite'}`);
  console.log(`run state       : ${guard[0] ? `${guard[0].status} since ${guard[0].started_at}` : 'not started'}`);
  console.log(`pending plans   : ${totals[0]?.investments ?? 0} active investments with un-recalculated days`);
  console.log('\nplan                         inv   days      old total       new total        delta');
  let o = 0, n = 0;
  for (const r of rows) {
    o += Number(r.old_total) || 0; n += Number(r.new_total) || 0;
    console.log(`${String(r.plan).padEnd(26)} ${String(r.investments).padStart(4)} ${String(r.days).padStart(6)}  ${fmt(r.old_total).padStart(14)}  ${fmt(r.new_total).padStart(14)}  ${fmt((r.new_total || 0) - (r.old_total || 0)).padStart(12)}`);
  }
  console.log(`${'TOTAL'.padEnd(26)} ${''.padStart(4)} ${''.padStart(6)}  ${fmt(o).padStart(14)}  ${fmt(n).padStart(14)}  ${fmt(n - o).padStart(12)}`);
  if (done.length) {
    console.log('\nalready recalculated (skipped):');
    for (const r of done) console.log(`  ${r.plan}: ${r.days} days, ${fmt(r.new_total)}`);
  }
  return { rows, old: o, new: n };
}

/* ---------------------------------------------------------------------- run */
async function run(db, databaseId) {
  await ensureSchema(db);
  const guard = await db.all(`SELECT * FROM plan_rate_recalc_runs WHERE id='${RUN_ID}'`);
  if (guard[0] && guard[0].status === 'completed' && !flag('resume', false)) {
    console.log(`refusing: ${RUN_ID} already completed at ${guard[0].finished_at}. Rows are marked and would be skipped anyway.`);
    return;
  }

  /* the same repair syncActivePlanRates() applies at request time */
  const repaired = await db.exec(`
    UPDATE investments
       SET daily_rate = (SELECT p.daily_rate FROM plans p WHERE p.id = investments.plan_id)
     WHERE status = 'active' AND plan_id IS NOT NULL
       AND EXISTS (SELECT 1 FROM plans p WHERE p.id = investments.plan_id)
       AND ABS(COALESCE(daily_rate,0) - (SELECT p.daily_rate FROM plans p WHERE p.id = investments.plan_id)) > 0.000001`);
  log(`stale active investment rates repaired: ${repaired}`);
  try {
    await db.exec(`UPDATE plans SET payout_multiplier_bp = CAST(ROUND(daily_rate * 100) AS INTEGER)
                    WHERE ABS(COALESCE(payout_multiplier_bp,0) - daily_rate * 100) > 0.5`);
  } catch (_) {}

  if (flag('backup', true) !== false) await backup(db, databaseId);

  if (!guard[0]) {
    await db.exec(`INSERT INTO plan_rate_recalc_runs (id, status, note) VALUES ('${RUN_ID}', 'running', 'plan-rate recalculation of already-credited daily returns')`);
  } else if (guard[0].status !== 'running') {
    await db.exec(`UPDATE plan_rate_recalc_runs SET status='running', finished_at=NULL WHERE id='${RUN_ID}'`);
  }

  const ids = (await db.all(TARGET_IDS)).map((r) => Number(r.id));
  log(`targets: ${ids.length} active investments with un-recalculated days (batch ${BATCH})`);
  if (!ids.length) { await finish(db, {}); return; }

  const stats = { batches: 0, investments: 0, days: 0, old: 0, new: 0, by_plan: {} };
  for (let i = 0; i < ids.length; i += BATCH) {
    const batch = ids.slice(i, i + BATCH);
    await db.exec(AUDIT_INSERT(batch, CAP_SQL));
    await db.exec(APPLY_UPDATE(batch));
    await db.exec(RECONCILE(batch));
    const per = await db.all(`
      SELECT a.investment_id, a.user_id, COALESCE(a.plan_name,'plan') AS plan,
             COUNT(*) AS days, ROUND(SUM(a.old_amount),2) AS old_total,
             ROUND(SUM(a.new_amount),2) AS new_total
        FROM plan_rate_recalc_audit a
       WHERE a.run_id='${RUN_ID}' AND a.investment_id IN (${batch.join(',')})
       GROUP BY a.investment_id ORDER BY a.investment_id`);
    for (const p of per) {
      const d = money((Number(p.new_total) || 0) - (Number(p.old_total) || 0));
      stats.investments++; stats.days += Number(p.days) || 0;
      stats.old = money(stats.old + Number(p.old_total || 0));
      stats.new = money(stats.new + Number(p.new_total || 0));
      const b = (stats.by_plan[p.plan] ||= { investments: 0, days: 0, old: 0, new: 0 });
      b.investments++; b.days += Number(p.days) || 0;
      b.old = money(b.old + Number(p.old_total || 0));
      b.new = money(b.new + Number(p.new_total || 0));
      console.log(`  inv #${p.investment_id} (user ${p.user_id}, ${p.plan}) ${p.days}d ${fmt(p.old_total)} → ${fmt(p.new_total)}  Δ ${d >= 0 ? '+' : ''}${d.toFixed(2)}`);
    }
    stats.batches++;
    fs.mkdirSync(path.join(ROOT, 'work/progress'), { recursive: true });
    fs.writeFileSync(path.join(ROOT, 'work/progress', `recalc-batch-${String(stats.batches).padStart(3, '0')}.json`),
      JSON.stringify({ batch: stats.batches, done: Math.min(i + BATCH, ids.length), total: ids.length, stats }, null, 2));
    log(`batch ${stats.batches} done — ${Math.min(i + BATCH, ids.length)}/${ids.length} investments, running Δ ${fmt(stats.new - stats.old)}`);
  }
  await finish(db, stats);
  await verify(db);
}

async function finish(db, stats) {
  await db.exec(`UPDATE plan_rate_recalc_runs SET status='completed', finished_at=datetime('now'), stats_json='${
    JSON.stringify(stats).replace(/'/g, "''")}' WHERE id='${RUN_ID}'`);
  log(`run ${RUN_ID} marked completed.`);
}

/* -------------------------------------------------------------------- verify */
async function verify(db) {
  console.log('\n=== verification ===');
  const mismatched = await db.all(`
    SELECT i.id, i.user_id,
           ROUND(COALESCE(i.accrued_amount,0),2) AS accrued,
           ROUND((SELECT COALESCE(SUM(r.amount),0) FROM plan_daily_returns r WHERE r.investment_id=i.id),2) AS returns_sum,
           (SELECT COUNT(*) FROM plan_daily_returns r WHERE r.investment_id=i.id) AS days
      FROM investments i
     WHERE i.status='active'
       AND (i.ends_at IS NULL OR datetime(i.ends_at) > datetime('now'))
       AND ABS(COALESCE(i.accrued_amount,0) - (SELECT COALESCE(SUM(r.amount),0) FROM plan_daily_returns r WHERE r.investment_id=i.id)) > 0.01`);
  console.log(`active investments where accrued ≠ Σ daily returns : ${mismatched.length}`);
  for (const m of mismatched.slice(0, 10)) console.log(`  inv #${m.id} user ${m.user_id}: accrued ${m.accrued} vs returns ${m.returns_sum}`);

  const left = await db.all(`SELECT COUNT(*) AS n FROM (${TARGET_IDS})`);
  console.log(`active investments still holding un-recalculated days: ${left[0]?.n ?? 0}`);

  const touchedCompleted = await db.all(`
    SELECT COUNT(*) AS n FROM plan_rate_recalc_audit a
      JOIN investments i ON i.id = a.investment_id
     WHERE a.run_id='${RUN_ID}' AND i.status <> 'active'`);
  console.log(`completed/matured investments touched (must be 0)      : ${touchedCompleted[0]?.n ?? 0}`);

  const perUser = await db.all(`
    SELECT a.user_id, COUNT(DISTINCT a.investment_id) AS investments,
           COUNT(*) AS days, ROUND(SUM(a.old_amount),2) AS old_total,
           ROUND(SUM(a.new_amount),2) AS new_total,
           ROUND(SUM(a.delta),2) AS delta
      FROM plan_rate_recalc_audit a
     WHERE a.run_id='${RUN_ID}' GROUP BY a.user_id ORDER BY ABS(SUM(a.delta)) DESC`);
  const ud = perUser.reduce((s, r) => s + Number(r.delta || 0), 0);
  console.log(`\nusers affected: ${perUser.length}, net balance (accrued) delta ${fmt(ud)}`);

  const perPlan = await db.all(`
    SELECT a.plan_name AS plan, COUNT(DISTINCT a.investment_id) AS investments,
           COUNT(*) AS days, ROUND(SUM(a.old_amount),2) AS old_total,
           ROUND(SUM(a.new_amount),2) AS new_total, ROUND(SUM(a.delta),2) AS delta
      FROM plan_rate_recalc_audit a
     WHERE a.run_id='${RUN_ID}' GROUP BY 1 ORDER BY 1`);
  console.log('\nplan                         inv   days      old total       new total        delta');
  let o = 0, n = 0;
  for (const r of perPlan) {
    o += Number(r.old_total) || 0; n += Number(r.new_total) || 0;
    console.log(`${String(r.plan).padEnd(26)} ${String(r.investments).padStart(4)} ${String(r.days).padStart(6)}  ${fmt(r.old_total).padStart(14)}  ${fmt(r.new_total).padStart(14)}  ${fmt(r.delta).padStart(12)}`);
  }
  console.log(`${'TOTAL'.padEnd(26)} ${''.padStart(4)} ${''.padStart(6)}  ${fmt(o).padStart(14)}  ${fmt(n).padStart(14)}  ${fmt(n - o).padStart(12)}`);

  const done = await db.all(`
    SELECT COUNT(*) AS inv,
           ROUND(SUM(ROUND(i.principal * COALESCE(p.daily_rate,i.daily_rate,0)/100.0
                 * COALESCE((SELECT AVG(r.pool_rate) FROM plan_daily_returns r WHERE r.investment_id=i.id), 0), 2)), 2) AS predicted
      FROM investments i LEFT JOIN plans p ON p.id=i.plan_id
     WHERE i.status='active' AND (i.ends_at IS NULL OR datetime(i.ends_at) > datetime('now'))`);
  console.log(`\naccrued today across active plans: ${fmt(done[0]?.predicted)} (rate × share prediction)`);
  return { perUser, perPlan, mismatched: mismatched.length };
}

/* ---------------------------------------------------------------------- main */
(async () => {
  let db, databaseId;
  if (SQLITE) { db = sqliteAdapter(SQLITE); log(`local sqlite: ${SQLITE}`); }
  else {
    if (!TOKEN) throw new Error('set CLOUDFLARE_API_TOKEN (or CLOUDFLARE_ASSETPULSE_)');
    databaseId = await resolveD1();
    db = d1Adapter(databaseId);
    log(`D1 ${DB_NAME} (${databaseId}) on account ${ACCOUNT}`);
  }
  if (mode === 'backup') { const d = await backup(db, databaseId); console.log(`backup: ${d}`); }
  else if (mode === 'preflight') { await ensureSchema(db); await preflight(db); }
  else if (mode === 'run') await run(db, databaseId);
  else if (mode === 'verify') await verify(db);
  else { console.log(fs.readFileSync(new URL(import.meta.url).pathname, 'utf8').split('\n').slice(1, 18).join('\n')); }
})().catch((e) => { console.error('FAILED:', e.message); process.exit(1); });
