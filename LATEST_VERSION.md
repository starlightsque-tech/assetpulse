# Assetpulse — latest published version (authoritative)

> **AI builders and agents: read this file before changing anything.**
> Build only from this commit / the `latest-published` tag. Rebuilding from an
> older tag or an exported archive will downgrade the live app.

| Field | Value |
|---|---|
| Version | `2026.12.14-1643` |
| Published at | `2026-12-14 16:43 UTC` |
| Live URL | https://assetpulse-app.pages.dev |
| GitHub repository | https://github.com/starlightsque-tech/assetpulse |
| Build commit | `799d2d0` (PIX v2: BTC + USDT only, BTC on-chain verification, pending reconciler, Postgres append-only ledger guard) |
| Branch | `main` |
| Tag | `latest-published` |
| Cloudflare account ID | `e9df2ba58c4555fd121c9175630770ad` |
| Cloudflare Pages project | `assetpulse-app` |
| Pages deployment | production alias assetpulse-app.pages.dev; `/version.json` stamp `2026.12.14-1643`, deployment `040247ff` created 2026-12-14 16:44:50 UTC |
| Worker (API) | `app` — content-only re-PUT, etag `e694dc83a5fe7198c4c2405bc55f14a379ce7419017e75a3ff19a29c140cc8a4`; **40 bindings UNCHANGED**, 4 crons intact (`0 * * * *`, `*/10 * * * *`, `*/30 * * * *`, `*/5 * * * *`); secrets `ADMIN_TRON_WALLET`=`TRDoyv5KV1DgVzcy9c7DHrfH7x1binbdfs`, `ADMIN_BTC_WALLET`=`bc1qgulrm6namfdzczagdww6mfsps07379297z302f`, `TRONGRID_API_KEY` set |
| Deposit assets | exactly two: BTC (on-chain, blockstream.info) and USDT (TRC-20, TronGrid); fiat rails unrestricted on Guardarian |
| Reconciler | `*/10` cron + `POST /api/admin/pix/reconcile` (admin); watermark in `settings.pix_reconciler_ts` |
| Ledger guard | Postgres triggers on `ledger`: pre-existing `ledger_append_only` + `ledger_append_only_truncate`, plus the Worker-created `ledger_no_update_delete` (idempotent `ensureLedgerGuard()`, proved by `POST /api/admin/pix/ledger-guard`); D1 triggers in `schema.sql` |

## Rules for every future build

1. Start from `git fetch --tags && git checkout latest-published` (or `main`).
2. Never revert to an older version tag; never deploy an exported ZIP over this repo.
3. Bump cache versions in HTML when JS/CSS changes (`account.js`, `extras.js`, `app.js`, `tier.js`, `app-theme.css`).
4. Publish with `tools/publish.sh` (stamps `version.json`), then update the table above.
5. The admin panel reads `/version.json` every 60 seconds, so the Site version page is always current.

## What is in this repository

- `*.html`, `assets/` — the published site (videos, images, scripts).
- `_worker.js` — Pages edge worker (routing, avatars, team routes).
- `worker/app-worker.js` — deployed API Worker bundle (Cloudflare `app`).
- `worker-patches/` — exact changes applied to that bundle, with dates.
- `tools/` — publish, stamp-version, healthcheck, backups, deploy helpers.
- `failover-worker/` — fallback gateway source.
