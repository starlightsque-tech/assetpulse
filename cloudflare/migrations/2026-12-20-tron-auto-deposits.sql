-- Automated TRONSCAN USDT TRC-20 deposits: fractional deposit intents + verified crypto deposits.
CREATE TABLE IF NOT EXISTS deposit_intents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  requested_amount REAL NOT NULL DEFAULT 0,
  expected_exact_amount DECIMAL(18,6) NOT NULL DEFAULT 0,
  expected_micro TEXT NOT NULL DEFAULT '0',
  status TEXT NOT NULL DEFAULT 'pending',
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  completed_at TEXT,
  tx_hash TEXT,
  credited_amount TEXT
);
CREATE INDEX IF NOT EXISTS ix_deposit_intents_user ON deposit_intents (user_id, status, id DESC);
CREATE INDEX IF NOT EXISTS ix_deposit_intents_status ON deposit_intents (status, expires_at);
CREATE INDEX IF NOT EXISTS ix_deposit_intents_micro ON deposit_intents (expected_micro, status);

CREATE TABLE IF NOT EXISTS crypto_deposits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER,
  deposit_intent_id INTEGER,
  tx_hash TEXT NOT NULL UNIQUE,
  from_address TEXT,
  to_address TEXT,
  raw_quant TEXT,
  confirmed_amount_usdt DECIMAL(18,6) NOT NULL DEFAULT 0,
  confirmed_micro TEXT NOT NULL DEFAULT '0',
  status TEXT NOT NULL DEFAULT 'unmatched',
  reason TEXT,
  block_ts INTEGER,
  confirmed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  claimed_at TEXT
);
CREATE INDEX IF NOT EXISTS ix_crypto_deposits_status ON crypto_deposits (status, id DESC);
CREATE INDEX IF NOT EXISTS ix_crypto_deposits_user ON crypto_deposits (user_id, id DESC);
CREATE INDEX IF NOT EXISTS ix_crypto_deposits_intent ON crypto_deposits (deposit_intent_id);

CREATE TABLE IF NOT EXISTS tron_poller_state (
  key TEXT PRIMARY KEY,
  value TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE UNIQUE INDEX IF NOT EXISTS ix_ledger_crypto_deposit_once
  ON ledger (reference_id)
  WHERE entry_type = 'CRYPTO_DEPOSIT';
