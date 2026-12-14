# AssetPulse — architecture (read before shipping)

## What actually runs today

| Layer | Reality |
|---|---|
| Hosting | Cloudflare **Pages, static upload**, project `assetpulse-app` |
| Edge routing | `_worker.js` (Pages **advanced mode**) — proxies `/api/*` to the Worker, serves the clean page routes |
| API | one Worker **`app`** (`https://app.assetpulse.workers.dev`) |
| Database | **Postgres over Hyperdrive**. `hardenEnv()` swaps `env.DB` to the Postgres connection whenever `HYPERDRIVE` is bound, so `SELECT …` on `env.DB` hits Postgres, not D1 |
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

`ledger` is never updated or deleted by application code. The D1 drop-in adds
SQLite triggers that make `UPDATE`/`DELETE` on `ledger` abort outright; the
Postgres side relies on convention (the app only ever inserts) — see
"Known gaps".

## PIX deposit flow (both implementations)

1. `POST /api/deposits/pix/create` `{fiat_amount_brl}` → pending `pix_deposits` row + Guardarian URL.
2. Browser opens the URL with `window.open(url,'_blank','noopener')`; the page then reveals step 2, the TXID box.
3. `POST /api/deposits/pix/verify-tx` `{deposit_id, tx_hash}` → five on-chain checks → `ready_to_approve`.
4. `GET /api/admin/deposits/pix` → admin queue.
5. `POST /api/admin/deposits/<id>/approve` → one atomic statement: claim, deposit ledger row, USDT mirror, $10 welcome bonus (once), 8.5% referral bonus. Idempotent.

See `PIX-DEPOSIT.md` for the provider URL details and the security checks.
