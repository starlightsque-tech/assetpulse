-- Assetpulse trade book (assetpulse_book) — deal result labels
-- 2026-12-14
--
-- The trade-centre generator used to book only positive results, so every day
-- was a win and the investor pool could never carry a loss. Deals now settle
-- with a signed result and the descriptive fields the admin "Trade centre deals
-- & results" card renders:
--
--   label              deal title, human readable ("Copper lot #412")
--   segment            Crypto desk / Equities / Commodities / Logistics /
--                      Energy / Real estate / Credit
--   realized_margin_pct realised P&L as a % of the capital deployed
--   result_status      'win' | 'loss' | 'flat'
--   closed_day         the cycle day the result was booked into (YYYY-MM-DD)
--
-- Apply with the guarded runner (skips duplicate-column errors):
--   node cloudflare/migrations/run-migration.mjs \
--     --db assetpulse_book \
--     --file cloudflare/migrations/2026-12-14-book-deal-labels.sql
--
-- The Worker self-heals the same columns on ensurePortal().

ALTER TABLE deals ADD COLUMN label TEXT;
ALTER TABLE deals ADD COLUMN segment TEXT;
ALTER TABLE deals ADD COLUMN realized_margin_pct REAL;
ALTER TABLE deals ADD COLUMN result_status TEXT;
ALTER TABLE deals ADD COLUMN closed_day TEXT;

CREATE INDEX IF NOT EXISTS ix_deals_closed_day ON deals(closed_day);
CREATE INDEX IF NOT EXISTS ix_deals_result_status ON deals(result_status);

-- Backfill the historical rows we can describe without inventing a result:
-- label is the title, closed_day the day the deal settled, and a status only
-- where realized_pnl already exists (history is never re-settled).
UPDATE deals SET label = title WHERE label IS NULL AND title IS NOT NULL;
UPDATE deals SET closed_day = date(settled_at) WHERE closed_day IS NULL AND settled_at IS NOT NULL;
UPDATE deals SET segment = CASE kind
    WHEN 'real_estate' THEN 'Real estate'
    WHEN 'loan' THEN 'Credit'
    ELSE 'Commodities'
  END
 WHERE segment IS NULL;
UPDATE deals
   SET result_status = CASE
         WHEN realized_pnl > 0 THEN 'win'
         WHEN realized_pnl < 0 THEN 'loss'
         ELSE 'flat'
       END
 WHERE result_status IS NULL AND status = 'settled' AND realized_pnl IS NOT NULL;
UPDATE deals
   SET realized_margin_pct = ROUND(realized_pnl / NULLIF(principal, 0) * 100, 4)
 WHERE realized_margin_pct IS NULL AND realized_pnl IS NOT NULL AND principal > 0;
