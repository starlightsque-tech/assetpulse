-- Multi-asset checkout invoices (five EVM assets + USDT-TRC20 + BTC).
-- Safe to run more than once: every statement is guarded.
-- Apply: node cloudflare/migrations/run-migration.mjs \
--          --db assetpulse_database \
--          --file cloudflare/migrations/2026-12-15-checkout-invoices-multi-asset.sql

CREATE TABLE IF NOT EXISTS checkout_invoices (
  id                  TEXT PRIMARY KEY,
  title               TEXT NOT NULL,
  base_amount_usd     REAL NOT NULL,
  expected_amount_usd REAL NOT NULL,
  asset               TEXT NOT NULL CHECK (asset IN (
    'USDT_POLYGON', 'USDT_BSC', 'USDC_BASE', 'USDC_ARBITRUM', 'USDC_ETH',
    'USDT_TRC20', 'BTC'
  )),
  settlement_address  TEXT NOT NULL,
  status              TEXT NOT NULL DEFAULT 'PENDING'
                      CHECK (status IN ('PENDING', 'PAID', 'EXPIRED')),
  tx_hash             TEXT,
  provider            TEXT,
  created_at          TEXT NOT NULL DEFAULT (datetime('now')),
  paid_at             TEXT
);

CREATE UNIQUE INDEX IF NOT EXISTS checkout_invoices_tx_hash
  ON checkout_invoices (tx_hash) WHERE tx_hash IS NOT NULL;

CREATE INDEX IF NOT EXISTS ix_checkout_invoices_pending
  ON checkout_invoices (settlement_address, asset, expected_amount_usd, status);
