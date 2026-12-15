-- Provider-Choice Directory: manual USDT (BSC / BEP20) deposits verified by TX hash.
CREATE TABLE IF NOT EXISTS manual_deposits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  provider TEXT NOT NULL DEFAULT '',
  method TEXT NOT NULL DEFAULT 'USDT BSC (BEP20)',
  amount REAL NOT NULL DEFAULT 0,
  tx_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'PENDING',
  reason TEXT,
  credited INTEGER NOT NULL DEFAULT 0,
  verified_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  reviewed_by TEXT,
  reviewed_at TEXT
);
CREATE UNIQUE INDEX IF NOT EXISTS ix_manual_deposits_tx ON manual_deposits (tx_hash);
CREATE INDEX IF NOT EXISTS ix_manual_deposits_user ON manual_deposits (user_id, id DESC);
CREATE UNIQUE INDEX IF NOT EXISTS ix_ledger_manual_deposit_once ON ledger (reference_id) WHERE entry_type = 'MANUAL_USDT_DEPOSIT';

-- TRC20 is the primary/default network; BSC (BEP20) is the backup path.
ALTER TABLE manual_deposits ADD COLUMN network TEXT DEFAULT 'TRC20';
CREATE INDEX IF NOT EXISTS ix_manual_deposits_network ON manual_deposits (network, status);
