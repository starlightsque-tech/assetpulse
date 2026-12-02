# Desk → pool mirror audit (2026-12-02)

## Finding

`settlement_runs` (D1 `BOOK_DB`) had `mirrored = 1` for **2026-11-29, 11-30 and
12-01**, but those days were missing from `investor_pool_daily` in the live
database. The rows *did* exist in the old D1 copy of the app database — the
mirroring happened before the app switched its `DB` binding, so the rows landed
in the retired database and the runs were flagged anyway. Nothing replayed them.

## Changes in `runTradeBookPipeline()` (worker version 340)

1. **Self-healing audit, every pass.** Before selecting unmirrored runs, every
   run with `mirrored = 1` is checked against `investor_pool_daily`; if its day
   is absent the flag is reset to `0` so it is ingested again in the same pass.
2. **Flag only after landing.** After `ingestPoolDay()` + `distributeDay()`, the
   pipeline re-reads `SELECT 1 FROM investor_pool_daily WHERE day = ?`. If the
   row is not there the run is logged in `errors` and left unmirrored — it can
   no longer be marked mirrored without a real row.

## Verification

- Closed runs audited: **8**, missing after backfill: **0**, flags reset: **0**
- `settlement_runs WHERE mirrored = 0` → **0**
- Manual `scheduled('0 * * * *')` (desk cycle) → `desk_cycle` heartbeat
  `2026-12-02 20:35:45`, `/api/admin/portal/overview` pool latest day
  **2026-12-01**
- Missing days 11-29/11-30/12-01 were backfilled earlier from the book runs
  (`source = desk-repair`), so the pool and the portal now agree.

The next closed run (2026-12-02 at 00:01 UTC) will be ingested by the hourly
poller and can only be flagged after the row is visibly in the live database.
