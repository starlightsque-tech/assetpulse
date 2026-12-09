# 2026-12-09 — daily payouts recalculated at the admin plan rate

Follows `2026-12-09-plan-rate-single-source.md`. That fix stopped new days from
being credited at a stale snapshot; this one reconciles the days that were
already credited.

## Scope
`investments.status = 'active'` **and** `ends_at` in the future. Completed /
matured / sold plans are not read for write, never stamped, never audited.

## Formula (the live engine's own, `distributeDay()`)
```
eff_rate = pool_max_daily_rate > 0 ? min(investor_pool_daily.pool_rate, cap)
                                   : investor_pool_daily.pool_rate
amount   = round2(principal × eff_rate × plans.daily_rate / 100)
```
`pool_rate` is already a percentage (day investor pool ÷ active capital), so a
Premium day reads `principal × 3.373117 × 10 / 100`.

## Tooling
`tools/recalc-plan-rates.mjs` — `backup | preflight | run | verify`, plus
`--sqlite` to rehearse on a local copy. Regression test:
`work/verify/verify-recalc.mjs` (asserts amounts, idempotency, completed plans
untouched, `accrued == Σ returns`).

## Safety
- `plan_daily_returns.rate_recalc_at` stamps every processed day; a day is never
  adjusted twice.
- `investments.accrued_amount` is reconciled to `Σ plan_daily_returns.amount`
  (not incremented), so an interrupted batch cannot double-count on resume.
- `plan_rate_recalc_audit`: one row per (run, day) — investment, user, plan, day,
  rate old→new, pool rate, old/new amount, delta.
- `plan_rate_recalc_runs` blocks a second completed run for the same run id.
- Tables dumped to `/home/user/assetpulse-backup/<timestamp>/` before any write.

## Result on production (run id `plan-rate-recalc-v1`)
3 active, not-yet-completed investments (Premium #23, Elite #24, Elite #29),
7 credited days, $36,512.03 → $36,512.03, **delta $0.00** — those days were
already credited at the admin rate, so no balance moved. The pass is now marked
complete, so re-running is a no-op.

## Open item (not actioned — out of scope by instruction)
Four `status='active'` rows whose cycle already ended but that have not been
settled still carry 1.5% / 2.5% snapshots on their credited days: #25, #26 (user
23), #27 (user 24), #28 (user 28). Credited $314.08 vs $865.18 at the admin
rate — a $551.10 shortfall that will be paid short when `settleMatured()` books
them. They are matured, so the recalculation deliberately skipped them; fixing
them is a separate decision.
