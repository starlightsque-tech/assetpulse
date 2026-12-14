# Assetpulse — latest published version (authoritative)

> **AI builders and agents: read this file before changing anything.**
> Build only from this commit / the `latest-published` tag. Rebuilding from an
> older tag or an exported archive will downgrade the live app.

| Field | Value |
|---|---|
| Version | `2026.12.14-1833` |
| Published at | `2026-12-14 18:34 UTC` |
| Live URL | https://assetpulse-app.pages.dev |
| GitHub repository | https://github.com/starlightsque-tech/assetpulse |
| Build commit | `main` after “Recover live build 2026.12.14-1749” (Privy purged, single Fund account card, /buy-crypto in-app provider popups with frame_url + prefill) |
| Branch | `main` |
| Tag | `latest-published` |
| Cloudflare account ID | `e9df2ba58c4555fd121c9175630770ad` |
| Cloudflare Pages project | `assetpulse-app` |
| Pages deployment | production alias assetpulse-app.pages.dev; `/version.json` stamp `2026.12.14-1833`, build `b0abe71` |
| Worker (API) | `app` — content-only re-PUT, etag `e694dc83a5fe7198c4c2405bc55f14a379ce7419017e75a3ff19a29c140cc8a4`; **40 bindings UNCHANGED**, 4 crons intact (`0 * * * *`, `*/10 * * * *`, `*/30 * * * *`, `*/5 * * * *`); secrets `ADMIN_TRON_WALLET`=`TRDoyv5KV1DgVzcy9c7DHrfH7x1binbdfs`, `ADMIN_BTC_WALLET`=`bc1qgulrm6namfdzczagdww6mfsps07379297z302f`, `TRONGRID_API_KEY` set |
| Deposit assets | exactly two: BTC (on-chain, blockstream.info) and USDT (TRC-20, TronGrid); fiat rails unrestricted on Guardarian |
| Reconciler | `*/10` cron + `POST /api/admin/pix/reconcile` (admin); watermark in `settings.pix_reconciler_ts` |
| Ledger guard | Postgres triggers on `ledger`: pre-existing `ledger_append_only` + `ledger_append_only_truncate`, plus the Worker-created `ledger_no_update_delete` (idempotent `ensureLedgerGuard()`, proved by `POST /api/admin/pix/ledger-guard`); D1 triggers in `schema.sql` |

## What changed in 2026.12.14-1900

- **Recovered the live build** (deploy `2026.12.14-1749`) back into git: every text
  asset was mirrored from the live site and the deployed Worker bundle
  (`worker/app-worker.js`) replaced the stale repo copy.
- **Privy removed completely**: `admin/privy.html`, `assets/privy-*.js|css`, the
  Privy migration/tooling, the `/admin/privy` route in `_worker.js` and the
  archived `PRIVY.md` are gone. No `privy` string remains in any served asset.
- **Dashboard overview** shows exactly one `Fund account` card (heading,
  description, button → `/buy-crypto`); the embedded-wallet / deposit /
  withdraw-USDT card is gone.
- **`/buy-crypto`**: asset choice (USDT-TRC20 primary, BTC secondary), USD/other
  fiat amount with a `$100` default and 50/100/250/500 quick chips, copyable
  admin address, five platforms and Proceed.
- **In-app provider popups**: every platform opens in an AssetPulse modal with an
  iframe and an amount/asset/currency header. `/api/deposits/pix/providers` now
  returns `frame_url`, `embed_mode`, `needs_key` and `prefill` per provider,
  built from the chosen asset + amount and the treasury payout address. Widget
  keys: `GUARDARIAN_WIDGET_TOKEN`, `MOONPAY_API_KEY`, `MERCURYO_WIDGET_ID`,
  `RAMP_HOST_KEY` (placeholders only in the repo). Providers that refuse framing
  stay inside the modal with a manual-payout panel and a clearly-marked
  last-resort checkout button.
- **Cache bump**: `sw.js` build constant and cache purge, `account.js` v117,
  `app.js` v65, `app-theme.css` v6 across every HTML page.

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
