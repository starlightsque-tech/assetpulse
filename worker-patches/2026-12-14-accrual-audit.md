# 2026-12-14 — daily accrual audit (branch fix/daily-accrual-audit)

## Engine (`worker/app-worker.js`)

- **Per-plan daily cap.** `distributeDay` now caps one day's credit at
  `principal × daily_rate/100 × tolerance` (setting `plan_daily_cap_tolerance`,
  default `1.05`). The cap and its reason are written to
  `plan_daily_returns.capped` / `cap_note`; the return value reports
  `capped_plans`. This stops a pool rate inflated by a tiny capital denominator
  from paying e.g. $977 on a $1,000 / 3% plan whose daily maximum is $30.
- **Idempotent accrual.** An existing `(investment_id, day)` row is updated in
  place and the investment accumulator is moved by the delta only — a re-run
  never inserts a second row and never double-pays. `accrued_pool_days` is
  never allowed to exceed `duration_days`.
- **Closed days only on the automatic path.** `distributePending` selects only
  days strictly before today (UTC) and honours `distribution_resume_from`.
  Today's live pool is not credited before the 23:00 UTC close; an explicit
  admin/backfill call can still pass `{ force: true }`.
- **Fee breakdown at settlement.** `payout_settlements` now stores
  `gross_profit`, `fee_pct`, `fee_amount`, `net_profit` alongside the existing
  net `profit`. `/api/me` joins the settlement and `index_funding_fees` so the
  client receives `gross_profit` / `fee_amount` / `fee_pct` / `net_profit`.
  `engineState().live.plans[]` exposes the same fields.

## UI (`assets/ledger-card.js`, `assets/account.js`)

- Milestones are state-aware: a day is **completed** only when its 24 h window
  has elapsed **and** a recorded `plan_daily_returns` row exists; an elapsed day
  without a result reads **Day N in progress**; a future day reads
  **Day N pending** with no figure. The final step reads *matured — paid* or
  *matured — payout pending*, never "Day 7 completed".
- Cycle days are matched by date (`started_at` date + N−1), not by array index,
  so a missing row can never shift another day's amount onto a milestone.
- A matured milestone shows **net +$X** with `gross`, `index funding fee` and
  `fee %` in the tooltip. The Completed ledger prints
  `gross · index funding fee · net` and never labels a gross figure as profit.
- Cache bumps: `account.js?v=115`, `ledger-card.js?v=38`, `app.js?v=62`.

## Migration

`cloudflare/migrations/2026-12-14-accrual-audit.sql` — additive columns and two
settings; wired into `.github/workflows/publish.yml`. The worker self-heals the
same columns on boot.

## Historical data

No pool day, daily return or settlement is rewritten by this change. Setting
`distribution_resume_from=2026-12-14` stops the automatic sweep from crediting
the stalled 2026-12-02 → 2026-12-13 days until an operator approves the
reconciliation (see the audit report for rows/dollars).
