-- AssetPulse — PIX direct-deposit flow (Cloudflare Pages Functions + D1 drop-in)
--
-- Apply with:
--   wrangler d1 execute assetpulse_db --file=schema.sql --remote
--
-- Money model: balances are DERIVED from the append-only `ledger` table. No
-- balance column is ever updated in place; approval is the only writer and a
-- ledger row can never be updated or deleted (triggers below enforce that).

PRAGMA foreign_keys = ON;

-- ---------------------------------------------------------------- deposits
CREATE TABLE IF NOT EXISTS pix_deposits (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id           INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  fiat_amount_brl   REAL    NOT NULL,
  -- 'USDT' (TRC-20, verified on TronGrid) or 'BTC' (Bitcoin on-chain,
  -- verified on blockstream.info)
  asset             TEXT    NOT NULL DEFAULT 'USDT' CHECK (asset IN ('USDT','BTC')),
  network           TEXT    NOT NULL DEFAULT 'TRC20',
  status            TEXT    NOT NULL DEFAULT 'pending'
                    CHECK (status IN ('pending','ready_to_approve','approved','rejected','expired')),
  -- filled by verify-tx
  payout_hash       TEXT,
  usdt_received     REAL,
  verified_at       TEXT,
  verify_note       TEXT,
  -- filled by approve
  approved_by       TEXT,
  approved_at       TEXT,
  amount_warning    INTEGER NOT NULL DEFAULT 0,
  -- 1 when the pending-PIX reconciler matched this row from an on-chain
  -- transfer instead of the customer pasting the TXID
  reconciled        INTEGER NOT NULL DEFAULT 0,
  created_at        TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- Replay protection: one on-chain transfer can only ever settle one deposit.
CREATE UNIQUE INDEX IF NOT EXISTS pix_deposits_payout_hash
  ON pix_deposits (payout_hash)
  WHERE payout_hash IS NOT NULL;

CREATE INDEX IF NOT EXISTS pix_deposits_user   ON pix_deposits (user_id, id DESC);
CREATE INDEX IF NOT EXISTS pix_deposits_status ON pix_deposits (status, id DESC);

-- ------------------------------------------------------------ ledger (base)
CREATE TABLE IF NOT EXISTS ledger (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id       INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  investment_id INTEGER,
  bucket        TEXT    NOT NULL,          -- deposit | capital | wab | bonus
  kind          TEXT    NOT NULL,
  amount        REAL    NOT NULL,          -- signed
  asset         TEXT,
  note          TEXT,
  created_at    TEXT    NOT NULL DEFAULT (datetime('now'))
);

-- Append-only metadata. Added separately so an existing deployment can run this
-- file without recreating the table (SQLite has no ADD COLUMN IF NOT EXISTS, so
-- a wrapper such as cloudflare/migrations/run-migration.mjs treats the
-- duplicate-column error as "already applied").
ALTER TABLE ledger ADD COLUMN entry_type   TEXT;
ALTER TABLE ledger ADD COLUMN reference_id INTEGER;
ALTER TABLE ledger ADD COLUMN tx_hash      TEXT;
ALTER TABLE ledger ADD COLUMN reviewer_id  TEXT;

CREATE INDEX IF NOT EXISTS ledger_user_bucket ON ledger (user_id, bucket);
CREATE INDEX IF NOT EXISTS ledger_entry_type  ON ledger (entry_type);

-- A welcome bonus can exist only once per user.
CREATE UNIQUE INDEX IF NOT EXISTS ledger_welcome_bonus_once
  ON ledger (user_id)
  WHERE entry_type = 'WELCOME_BONUS';
-- A PIX deposit can be credited only once.
CREATE UNIQUE INDEX IF NOT EXISTS ledger_pix_deposit_once
  ON ledger (reference_id)
  WHERE entry_type = 'PIX_DEPOSIT';

-- Immutability: the ledger is append-only. Rewriting history is a hard error.
CREATE TRIGGER IF NOT EXISTS ledger_no_update
BEFORE UPDATE ON ledger
BEGIN
  SELECT RAISE(ABORT, 'ledger is append-only');
END;

CREATE TRIGGER IF NOT EXISTS ledger_no_delete
BEFORE DELETE ON ledger
BEGIN
  SELECT RAISE(ABORT, 'ledger is append-only');
END;

-- A deposit row that has been approved can never be un-approved.
CREATE TRIGGER IF NOT EXISTS pix_deposits_no_reapprove
BEFORE UPDATE OF status ON pix_deposits
WHEN OLD.status = 'approved' AND NEW.status <> 'approved'
BEGIN
  SELECT RAISE(ABORT, 'approved PIX deposit is final');
END;

-- ---------------------------------------------------------------- users
-- The drop-in only needs these three columns from the host app's users table.
-- They are listed here for a fresh database; on an existing one they are
-- already present and the statements are skipped by the migration runner.
CREATE TABLE IF NOT EXISTS users (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  email           TEXT UNIQUE,
  full_name       TEXT,
  referred_by     INTEGER,
  first_deposit_at TEXT,
  notify_channel  TEXT DEFAULT 'auto',
  created_at      TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Deposit / withdrawal approval notification delivery failures (best-effort log)
CREATE TABLE IF NOT EXISTS notification_delivery_log (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER,
  channel    TEXT,
  template   TEXT,
  title      TEXT,
  status     TEXT,
  error      TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- --------------------------------------------------------- derived balances
-- Read-only view: every balance the UI shows is a SUM over the ledger.
DROP VIEW IF EXISTS v_user_balances;
CREATE VIEW v_user_balances AS
SELECT
  user_id,
  ROUND(COALESCE(SUM(CASE WHEN bucket = 'deposit' THEN amount END), 0), 8) AS deposit,
  ROUND(COALESCE(SUM(CASE WHEN bucket = 'capital' THEN amount END), 0), 2) AS capital,
  ROUND(COALESCE(SUM(CASE WHEN bucket = 'wab'     THEN amount END), 0), 2) AS wab,
  ROUND(COALESCE(SUM(CASE WHEN bucket = 'bonus'   THEN amount END), 0), 2) AS bonus,
  ROUND(COALESCE(SUM(amount), 0), 2)                                       AS total
FROM ledger
GROUP BY user_id;
