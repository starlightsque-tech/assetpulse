# Runbook — plan-rate fix deploy + daily-payout recalculation (2026-12-09)

Status: **prepared, not yet executed.** Blocked on credentials (see bottom).

## What is ready

| Piece | File | State |
|---|---|---|
| Plan-rate fix (admin `plans.daily_rate` is the single source of truth) | `worker/app-worker.js`, `assets/app.js`, `assets/account.js`, `assets/ledger-card.js`, `work/verify/verify-plan-rates.mjs` | committed |
| Daily-payout recalculation | `tools/recalc-plan-rates.mjs` | committed, tested locally |
| Recalc regression test | `work/verify/verify-recalc.mjs` | passes (see output below) |
| Worker re-upload (content only, bindings + crons preserved) | `tools/deploy-worker.mjs` | committed |

## Recalculation — what it does

Scope: `investments.status = 'active'` **and** `ends_at` in the future. Completed,
matured and sold plans are never read for write, never stamped, never in the audit.

Formula (identical to `distributeDay()`; not a new one):

```
eff_rate = pool_max_daily_rate > 0 ? min(investor_pool_daily.pool_rate, cap) : investor_pool_daily.pool_rate
amount   = round2(principal × eff_rate × plans.daily_rate / 100)
```

Safety:

* `plan_daily_returns.rate_recalc_at` is stamped on every processed day → a day is
  never adjusted twice.
* `investments.accrued_amount` is **reconciled** to `Σ plan_daily_returns.amount`
  (not incremented), so a resumed or repeated run cannot drift.
* `plan_rate_recalc_audit` keeps one row per (run, day): investment id, user id,
  plan, day, `rate_old`, `rate_new`, `pool_rate`, old amount, new amount, delta.
* `plan_rate_recalc_runs` refuses a second completed run for the same run id.
* Tables are dumped to `/home/user/assetpulse-backup/<timestamp>/` before the first write
  (D1 export API, then per-table JSON dumps).

## Order of operations

```bash
cd /home/user/assetpulse
export CLOUDFLARE_API_TOKEN="$CLOUDFLARE_ASSETPULSE_"
export CLOUDFLARE_ACCOUNT_ID=e9df2ba58c4555fd121c9175630770ad

# 1. backup (also happens automatically at the start of `run`)
node tools/recalc-plan-rates.mjs backup

# 2. read-only preview: per-plan investments, days, old vs new totals
node tools/recalc-plan-rates.mjs preflight

# 3. apply in batches (safe to interrupt; rerun resumes)
node tools/recalc-plan-rates.mjs run --batch 25

# 4. invariants
node tools/recalc-plan-rates.mjs verify
```

Local proof without touching production:

```bash
node work/verify/verify-recalc.mjs     # builds a SQLite replica, asserts amounts,
                                       # idempotency, completed plans untouched
```

## Deploy

```bash
node tools/deploy-worker.mjs           # content-only PUT, aborts if bindings/crons change
tools/publish.sh                       # stamps version.json, uploads Pages
git push origin main                   # + move tags latest-published / v<version>
```

## Blocker (as of 2026-12-09 09:45 UTC)

* `CLOUDFLARE_ASSETPULSE_` → `GET /client/v4/user/tokens/verify` = **Invalid API Token**.
  The other token in the sandbox (`CLOUDFLARE_API_TOKEN`) is valid but belongs to
  account `023557b06e1025db8f189de6c7b70e56` and gets `9109 Unauthorized` on
  account `e9df2ba5…`, so it cannot reach the D1 database, the Worker or Pages.
* `ASSETPULSE_GITHUB_API_` → `GET https://api.github.com/repos/starlightsque-tech/assetpulse`
  = **401**; the value is a GitLab token (`glpat-…`, valid on gitlab.com), not a GitHub PAT.
  `GITHUB_API_KEY` (the only working GitHub credential) is `pull: true, push: false`,
  so it can clone but not push.
* `/home/user/assetpulse` did not survive the sandbox restart; the repo was re-cloned
  from GitHub and the fix re-applied from `assetpulse-plan-rate-fix.patch`
  (commit `3abda9b`, identical tree to `b1ba3a4`).

Nothing was deployed, no D1 row was written, and `version.json` still says
`2026.12.09-0835` — the live app is untouched.
