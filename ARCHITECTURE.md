# AssetPulse — architecture (read before shipping)

## What actually runs today

| Layer | Reality |
|---|---|
| Hosting | Cloudflare **Pages, static upload**, project `assetpulse-app` |
| Edge routing | `_worker.js` (Pages **advanced mode**) — proxies `/api/*` to the Worker, serves the clean page routes |
| API | one Worker **`app`** (`https://app.assetpulse.workers.dev`) |
| Database | **PostgreSQL via PgBouncer + postgres.js (env.DATABASE_URL)**. `hardenEnv()` swaps `env.DB` to the Postgres connection whenever `DATABASE_URL` is set, so `SELECT …` on `env.DB` hits Postgres, not D1 |
| D1 | still bound as `DB`, but the live tables live in Postgres; `cloudflare/migrations/*.sql` only ever reach D1 |
| Build step | none for the site. Static HTML + hand-written CSS/JS |

### Consequence for `functions/`

This repo also contains a complete **Pages Functions + D1 drop-in** for the PIX
flow (`/functions`, `schema.sql`, `wrangler.toml`, `.dev.vars.example`). It is a
real, runnable implementation — but **it is not what serves
assetpulse-app.pages.dev**.

Verified against the live project (Pages API, 2026-12-14):

* `build_config.build_command` is empty — the project is a direct upload, not a
  Git-built app.
* The deployment includes `_worker.js`. Per Cloudflare's Pages documentation,
  when `_worker.js` exists Pages runs in **advanced mode** and the `functions/`
  directory is **not compiled**. The two mechanisms are mutually exclusive.

So `functions/api/**` would never execute on this project. To keep the flow
working on the real site, the same contract is implemented natively in
`worker/app-worker.js` (module source: `worker-patches/2026-12-14-pix.js`) with
identical paths, payloads and semantics. Both implementations exist, and the
same `pix-deposit.html` / `admin-pix.html` talk to either one.

## Balance model

Balances are **derived by summing the append-only `ledger` table** — that was
already true before this build (`balances()` = `SELECT bucket, SUM(amount) …
GROUP BY bucket` plus `asset_balances` for crypto units). The PIX flow does not
add a second balance system:

| Bucket | Meaning |
|---|---|
| `deposit` | crypto/PIX deposits (also mirrored into `asset_balances` USDT, which is what the dashboard's deposit figure reads) |
| `capital` | investable capital, referral bonuses |
| `wab` | withdrawable balance |
| `bonus` | reward credit, welcome bonus |

`ledger` is append-only in both stores. The D1 drop-in ships SQLite triggers
that abort `UPDATE`/`DELETE` on `ledger`; the live Postgres store gets the same
guarantee from `ledger_append_only()` + the `ledger_no_update_delete` trigger,
created idempotently by the Worker (`ensureLedgerGuard`, run from the PIX
ensure-schema path and by `POST /api/admin/pix/ledger-guard`).

Consequence to know before shipping: the few legacy code paths that rewrote a
ledger row (admin `/api/admin/ledger` edits, the withdrawal-amount adjustment,
and the two `diag` cleanup deletes) now hit the trigger. The withdrawal path
already swallows the error (the request succeeds, the ledger note is not
rewritten); the admin ledger-edit endpoint returns a 500 instead of silently
rewriting history; diag cleanups leave `…@assetpulse.test` residue behind. That
is the intended trade-off — record a correction as a new row.

## Deposit flow (both implementations)

1. `POST /api/deposits/pix/create` `{fiat_amount_brl, asset}` where `asset` is
   `BTC` or `USDT` → pending `pix_deposits` row (`asset`, `network`) + a
   Guardarian URL whose `crypto_currencies_list` contains only those two assets
   and whose fiat rail list is left unrestricted.
2. Browser opens the URL with `window.open(url,'_blank','noopener')`; the page
   then reveals step 2 with the wallet for the chosen asset (copy button) and the
   TXID box.
3. `POST /api/deposits/pix/verify-tx` `{deposit_id, tx_hash}` → five on-chain
   checks on the chain named by the deposit row (TronGrid for USDT,
   blockstream.info for BTC) → `ready_to_approve`.
   The `*/10` cron also reconciles unclaimed incoming USDT into `pending` rows
   (`POST /api/admin/pix/reconcile` for on-demand runs).
4. `GET /api/admin/deposits/pix` → admin queue (asset, reconciled badge, explorer link).
5. `POST /api/admin/deposits/<id>/approve` → one atomic statement: claim, deposit ledger row, USDT mirror, $10 welcome bonus (once), 8.5% referral bonus. Idempotent.

See `PIX-DEPOSIT.md` for the provider URL details and the security checks.
