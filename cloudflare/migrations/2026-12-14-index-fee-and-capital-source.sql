-- Assetpulse — index funding fee + investor-pool capital source
-- 2026-12-14
--
-- 1. investor_pool_daily gains the capital-source breakdown, so every posted day
--    records whether the pool was sized on real investors' active capital or on
--    the company desk's own capital (and which company figure was used).
-- 2. plans.index_funding_fee is a per-plan override of the admin default
--    (settings.index_funding_fee_default, 15%). NULL = inherit the default, 0 =
--    waived for that plan.
-- 3. index_funding_fees is the audit trail: one row per settled plan, so
--    re-running settlement can never double-charge.
--
-- RUNNING IT. SQLite has no "ADD COLUMN IF NOT EXISTS", so this file is applied
-- through the guarded runner in this folder, which executes each statement on
-- its own and treats "duplicate column name" / "already exists" as success:
--
--   node cloudflare/migrations/run-migration.mjs \
--     --db assetpulse_database \
--     --file cloudflare/migrations/2026-12-14-index-fee-and-capital-source.sql
--
-- (or: npx wrangler@3 d1 execute assetpulse_database --remote --file=<this file>
-- on a database that has never had these columns, then this file is a no-op on
-- every later run because every column/table is created with IF NOT EXISTS or
-- skipped by the runner).
--
-- The Worker ALSO self-heals: ensureEngine() re-runs the same guarded ALTERs on
-- boot, so a deployment is never dependent on this file having been applied.

-- ---- investor_pool_daily: capital source -----------------------------------
ALTER TABLE investor_pool_daily ADD COLUMN capital_source TEXT;
ALTER TABLE investor_pool_daily ADD COLUMN capital_users REAL DEFAULT 0;
ALTER TABLE investor_pool_daily ADD COLUMN capital_company REAL DEFAULT 0;
ALTER TABLE investor_pool_daily ADD COLUMN capital_note TEXT;

-- Every pre-existing day was sized on real users' active capital: that is what
-- active_capital has always held.
UPDATE investor_pool_daily
   SET capital_users = COALESCE(active_capital, 0),
       capital_source = 'users',
       capital_note = 'backfilled: real user active capital'
 WHERE capital_source IS NULL;

-- ---- plans: per-plan index funding fee override ----------------------------
ALTER TABLE plans ADD COLUMN index_funding_fee REAL;

-- ---- index funding fee audit trail -----------------------------------------
CREATE TABLE IF NOT EXISTS index_funding_fees (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  investment_id INTEGER,
  user_id      INTEGER,
  plan_name    TEXT,
  gross_profit REAL,
  fee_pct      REAL,
  fee_amount   REAL,
  capital      REAL,
  net_credited REAL,
  reinvested   INTEGER DEFAULT 0,
  day          TEXT,
  created_at   TEXT DEFAULT (datetime('now'))
);
CREATE UNIQUE INDEX IF NOT EXISTS ux_index_funding_fees_investment
  ON index_funding_fees(investment_id);
CREATE INDEX IF NOT EXISTS ix_index_funding_fees_day
  ON index_funding_fees(day);

-- ---- admin default ---------------------------------------------------------
INSERT INTO settings (key, value) VALUES ('index_funding_fee_default', '15')
  ON CONFLICT(key) DO NOTHING;
