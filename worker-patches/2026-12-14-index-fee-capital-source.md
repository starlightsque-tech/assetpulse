# 2026-12-14 — index funding fee, real-user capital pool, genuine trade losses

Applied directly to the deployed Worker bundle `worker/app-worker.js`
(Cloudflare Worker `app`, content-only re-PUT, bindings preserved) and to the
front-end bundles in `assets/`. The D1 side is in
`cloudflare/migrations/2026-12-14-*.sql`, applied with
`cloudflare/migrations/run-migration.mjs`.

## 1. Index funding fee (profit only)

- `settings.index_funding_fee_default` = 15 (seeded, admin editable).
- `plans.index_funding_fee` = per-plan override; NULL inherits, 0 waives.
- At maturity: `fee = accrued_profit × pct / 100`;
  the investor is credited `capital + (accrued_profit − fee)`.
- The fee is resolved at settlement time, so it applies to plans already
  running, not only new ones.
- `index_funding_fees` is the audit table with a UNIQUE index on
  `investment_id`; `settleMatured` also short-circuits on
  `payout_settlements`, so re-running settlement can never double-charge.
- Auto-reinvest: fee comes off profit first, then the FULL principal is rolled
  into a new cycle on the same plan (existing slot accounting unchanged); the
  net profit stays on the capital balance.
- Ledger rows: `payout` (gross profit) + `index_funding_fee` (negative) +
  `principal`, so the capital balance movement is exact and auditable.

## 2. Capital source per day

`resolveCapitalSource(env, day)` is decided on every cycle call:

- Real users: `SUM(principal)` of investments active on the day. If > 0 the day
  is `capital_source='users'`, `capital_users=sum`, `capital_company=0`, and
  `pool_rate = investor_pool ÷ sum`.
- Otherwise `companyDeskCapital()`: `settings.company_desk_capital` when set,
  else the live trade book — `SUM(bots.capital)` for active partner/investor
  bots raised to `SUM(deals.principal)` for active deals when that is larger.
  No hardcoded figure. Recorded as `capital_source='company'`.
- Because it is re-evaluated each cycle, the day flips back to `users` the
  moment one plan becomes active.
- `investor_pool_daily` stores `capital_source / capital_users /
  capital_company / capital_note`; `engineState().pool` and `.poolHistory`
  expose them.

The accrual formula is unchanged and verified exact:
`daily profit = pool × (user capital ÷ total active capital) × plan daily_rate%`
(`distributeDay` computes `principal × pool_rate × rate/100` with
`pool_rate = pool ÷ total active capital`).

## 3. Trade centre: real losses

- `dealOutcome(deal, cycleDate)` is a pure function of
  `hash(deal.id : cycleDate : settles_at)` through `mulberry32` — no
  `Math.random`, so replaying a day never rewrites history.
- ~60% wins / ~34% losses / ~6% flat. Winners: `margin × 0.25–1.30 × day
  factor`. Losers: `0.2%–4.5%` of deployed capital × loss factor (smaller than
  winners on average). ~16% of days are risk-off (day factor 0.25–0.55), which
  is what lets a day close negative.
- `settleDeal` writes `realized_pnl` (signed), `label`, `segment`
  (Crypto desk / Equities / Commodities / Logistics / Energy / Real estate /
  Credit), `realized_margin_pct`, `result_status`, `closed_day`. Already
  settled deals are never re-settled.
- `closeCycle` nets losses; a negative day closes `status='loss'` with
  `investor_pool_amt = 0`, and `computePoolDay` posts pool 0 with the loss in
  `carried_in` so the deficit carries forward.

## 4. Admin APIs (existing `requireAdmin` guard)

- `GET/POST /api/admin/index-funding` — default + per-plan fees. Accepts
  snake_case and camelCase, plans patched by id OR slug.
- `GET /api/admin/capital-sources?days=30` — per-day source, split, pool, rate,
  net P&L, top-50 contributor list, company capital.
- `GET /api/admin/trade-results?days=30` — per-day deals with label, segment,
  capital, signed P&L and WON/LOST/FLAT, plus wins/losses/win-rate/net.

## 5. Front-end

- `assets/invest-card.js`: `renderPoolResultsCard(host)` (5 columns incl.
  Active capital, company desk tag, formula line, 15s refresh, single timer),
  index fee in `planMeta` fine print.
- `assets/account.js`: pool card mounted on the dashboard (after the live
  earnings / slots grid, before `#ap-ledger`) and on active plans (under the
  title); cache version bumped.
- `assets/portal-admin.js`: three cards — capital sources, index funding fee
  editor, trade centre deals & results — registered as admin tabs.

## Verification

`node work/verify-index-fee-pool.mjs` — 16 assertions against throwaway
`node:sqlite` databases through the real bundle (fee maths, waive/override,
idempotent re-settlement, auto-reinvest, users→company→users flip, negative
carry, 1,200-deal outcome distribution and deterministic replay, losing cycle).
