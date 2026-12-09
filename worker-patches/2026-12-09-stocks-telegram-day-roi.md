# 2026-12-09 — stock holding lifecycle, Telegram pool post, per-day ROI

Applied against `worker/app-worker.js` (Worker `app`) and the front-end bundle
loaded by `account.js`.

## 1. Stock holdings are active until their own cycle ends

**Symptom.** A purchase appeared immediately under "Closed holdings" as
`matured · profit $0.00`, and "Active share holdings" stayed at 0.

**Fix.**
- `POST /api/stocks/buy` now writes the whole lifecycle explicitly:
  `status = 'active'`, `started_at = datetime('now')`, `ends_at =
  datetime('now', '+N days')`, `payout/profit/exit_price/settled_at = NULL`.
  Maturity is never written at purchase.
- `GET /api/stocks` derives the row's status from `settled_at` and the real
  `ends_at`; a row stamped "matured" with no settlement and a future `ends_at`
  is returned as `active`.
- `repairStockHoldings()` (called from `ensureStocks`) restores such rows in D1
  to `active` and clears the bogus payout/profit. Rows with a real
  `settled_at`, sold rows and completed rows are never touched.
- `POST /api/stocks/sell` accepts a mislabelled-but-open row and claims it with
  `WHERE status = <previous status>` so an early sale still credits
  principal + profit exactly once.

## 2. Telegram investor-pool post uses the settlement row the app shows

**Symptom.** The daily post's pool / active capital / credited figures came from
Admin → Home stats (`stat_capital`, `stat_deposits`, `stat_live`), not from the
day's settlement, so they did not match the Invest page.

**Fix.** `buildPoolPost()` now reads only `investor_pool_daily` for the day:
`pool_rate`, `investor_pool`, `active_capital`, `net_pnl`, `paid_amount`
(falling back to the day's `plan_daily_returns` sum for credited). The investor
count may still come from the admin display override; every number is the same
record `/api/invest/engine` serves to the app, with the same 2-dp rounding.

## 3. Day milestones show the plan's real profit per day

`GET /api/me` adds `daily_returns` (`[{day, amount}]`, oldest first) to each
investment from `plan_daily_returns`. `assets/ledger-card.js` prints the
matching day's credited amount on the right of each completed milestone row
(day 1 → first credited day, day 2 → second, ...). Layout is unchanged; the
value simply fills the empty right-hand cell.
