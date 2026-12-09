# 2026-12-09 — plan percentage: plans.daily_rate is the single source of truth

## Symptom
Admin panel / strategy page: Starter 3%/day (21% over 7 days), Growth 7%/day
(49% over 7 days). The same investor's Active plans page showed Growth 2.5%,
Starter 1.5%, and the plan detail header showed "Plan percentage 100%".

## Cause
- `investments.daily_rate` is a snapshot taken at activation. Older rows still
  carried default multipliers (1.5 / 2.5), so active-plan cards and the
  distribution query (`COALESCE(i.daily_rate, p.daily_rate)`) kept paying and
  showing the stale snapshot even after the admin changed the plan.
- The plan detail header read `plans.payout_multiplier_bp`, whose schema default
  is 10000 = 100%, instead of the admin-set `plans.daily_rate`.
- The strategy card printed `daily_rate` under a "daily ROI" badge.

## Fix (worker/app-worker.js)
- New `syncActivePlanRates(env)` repairs every active investment whose stored
  `daily_rate` differs from its plan's admin `daily_rate`, and derives the
  legacy `plans.payout_multiplier_bp` from `daily_rate`. It runs before
  `/api/me`, `/api/invest/engine`, `distributeDay()` and `settleMatured()`.
  Completed investments are never rewritten — their payout is already booked.
- Distribution and settlement now prefer `plans.daily_rate`
  (`COALESCE(p.daily_rate, i.daily_rate, 0)`), so per-day profit and the
  settlement multiplier use the admin value even if a row were missed.
- Auto-reinvest births the new cycle at the plan's admin rate.
- `/api/me` returns the plan's admin rate as the investment's effective
  `daily_rate` for active rows (historical rate for completed rows).
- `/api/invest/engine` returns `daily_rate` per plan; the legacy
  `payout_multiplier_bp` is derived from it.
- Admin plan create/update keeps `payout_multiplier_bp = daily_rate × 100` in
  step, so no consumer can read a 100% default again.

## Fix (assets)
- `app.js` plan card: shows only `TOTAL ROI` = admin daily × duration
  (Starter 21%, Growth 49%); "Total return" tile and illustrative return use
  the same total.
- `account.js` plan detail: "Plan percentage" reads the admin daily rate.
- `ledger-card.js` active-plan row shows the admin daily rate without trailing
  zeros, so Starter reads 3% daily and Growth 7% daily.

## Manual repair (already applied automatically on first request)
```sql
UPDATE investments
   SET daily_rate = (SELECT p.daily_rate FROM plans p WHERE p.id = investments.plan_id)
 WHERE status = 'active' AND plan_id IS NOT NULL
   AND EXISTS (SELECT 1 FROM plans p WHERE p.id = investments.plan_id)
   AND ABS(COALESCE(daily_rate,0) - (SELECT p.daily_rate FROM plans p WHERE p.id = investments.plan_id)) > 0.000001;
```
