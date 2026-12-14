-- 2026-12-14 — daily accrual audit: per-row cap trail + fee breakdown on payouts.
-- Everything is additive; no historical amount or settlement is rewritten.
ALTER TABLE plan_daily_returns ADD COLUMN capped INTEGER NOT NULL DEFAULT 0;
ALTER TABLE plan_daily_returns ADD COLUMN cap_note TEXT;
ALTER TABLE payout_settlements ADD COLUMN gross_profit REAL;
ALTER TABLE payout_settlements ADD COLUMN fee_pct REAL;
ALTER TABLE payout_settlements ADD COLUMN fee_amount REAL;
ALTER TABLE payout_settlements ADD COLUMN net_profit REAL;
INSERT OR IGNORE INTO settings (key, value) VALUES ('plan_daily_cap_tolerance', '1.05');
INSERT OR IGNORE INTO settings (key, value) VALUES ('distribution_resume_from', '');
