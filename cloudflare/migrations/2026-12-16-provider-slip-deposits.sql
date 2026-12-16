-- Provider deposit slips: after paying via a provider the investor uploads the
-- payment slip (image or PDF) instead of a transaction hash. The deposit waits
-- in a pending queue; an admin approves (credits the balance) or rejects it.
CREATE TABLE IF NOT EXISTS provider_slip_deposits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  provider TEXT NOT NULL DEFAULT '',
  provider_id TEXT NOT NULL DEFAULT '',
  network TEXT NOT NULL DEFAULT 'TRC20',
  asset TEXT NOT NULL DEFAULT 'USDT',
  amount REAL NOT NULL DEFAULT 0,
  fiat_amount REAL,
  fiat_currency TEXT,
  slip TEXT NOT NULL DEFAULT '',
  slip_name TEXT,
  slip_type TEXT,
  slip_key TEXT,
  status TEXT NOT NULL DEFAULT 'PENDING',
  reason TEXT,
  credited INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  reviewed_by TEXT,
  reviewed_at TEXT
);
CREATE INDEX IF NOT EXISTS ix_provider_slip_user ON provider_slip_deposits (user_id, id DESC);
CREATE INDEX IF NOT EXISTS ix_provider_slip_status ON provider_slip_deposits (status, id DESC);
CREATE UNIQUE INDEX IF NOT EXISTS ix_ledger_provider_slip_once ON ledger (reference_id) WHERE entry_type = 'PROVIDER_SLIP_DEPOSIT';
