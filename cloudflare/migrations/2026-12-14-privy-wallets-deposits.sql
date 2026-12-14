-- Assetpulse — Privy login, embedded wallets, onramp deposits and USDT withdrawals.
-- Idempotent: the guarded runner treats "duplicate column name" as already applied.

CREATE TABLE IF NOT EXISTS privy_accounts (
  privy_user_id   TEXT PRIMARY KEY,
  user_id         INTEGER NOT NULL,
  email           TEXT,
  wallet_tron     TEXT,
  wallet_evm      TEXT,
  wallet_tron_id  TEXT,
  wallet_evm_id   TEXT,
  login_method    TEXT,
  created_at      TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE UNIQUE INDEX IF NOT EXISTS privy_accounts_user ON privy_accounts (user_id);
CREATE INDEX IF NOT EXISTS privy_accounts_email ON privy_accounts (email);

ALTER TABLE deposits ADD COLUMN privy_user_id TEXT;
ALTER TABLE deposits ADD COLUMN country TEXT;
ALTER TABLE deposits ADD COLUMN currency TEXT;
ALTER TABLE deposits ADD COLUMN fiat_amount REAL;
ALTER TABLE deposits ADD COLUMN payment_method TEXT;
ALTER TABLE deposits ADD COLUMN tx_hash TEXT;
ALTER TABLE deposits ADD COLUMN admin_wallet TEXT;
ALTER TABLE deposits ADD COLUMN provider TEXT;
ALTER TABLE deposits ADD COLUMN privy_transaction_id TEXT;
ALTER TABLE deposits ADD COLUMN onramp_status TEXT;

ALTER TABLE withdrawals ADD COLUMN privy_user_id TEXT;
ALTER TABLE withdrawals ADD COLUMN tx_hash TEXT;
ALTER TABLE withdrawals ADD COLUMN admin_wallet TEXT;
ALTER TABLE withdrawals ADD COLUMN sent_at TEXT;

CREATE INDEX IF NOT EXISTS idx_deposits_privy ON deposits (privy_user_id, id DESC);
CREATE INDEX IF NOT EXISTS idx_deposits_tx ON deposits (tx_hash);
CREATE INDEX IF NOT EXISTS idx_withdrawals_privy ON withdrawals (privy_user_id, id DESC);

CREATE TABLE IF NOT EXISTS privy_chain_events (
  tx_hash          TEXT PRIMARY KEY,
  chain            TEXT NOT NULL DEFAULT 'tron',
  from_address     TEXT,
  to_address       TEXT,
  amount_usdt      REAL,
  block_ts         INTEGER,
  seen_at          TEXT NOT NULL DEFAULT (datetime('now')),
  matched_deposit_id INTEGER
);
CREATE INDEX IF NOT EXISTS privy_chain_events_seen ON privy_chain_events (seen_at DESC);

CREATE TABLE IF NOT EXISTS privy_webhook_events (
  svix_id     TEXT PRIMARY KEY,
  event_type  TEXT,
  received_at TEXT NOT NULL DEFAULT (datetime('now')),
  payload     TEXT
);
