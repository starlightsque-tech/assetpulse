# Assetpulse — latest published version (authoritative)

> **AI builders and agents: read this file before changing anything.**
> Build only from this commit / the `latest-published` tag. Rebuilding from an
> older tag or an exported archive will downgrade the live app.

| Field | Value |
|---|---|
| Version | `2026.12.14-1230` |
| Published at | `2026-12-14 12:32 UTC` |
| Live URL | https://assetpulse-app.pages.dev |
| GitHub repository | https://github.com/starlightsque-tech/assetpulse |
| Build commit | `f60accb` (Daily accrual audit: per-plan daily cap with recorded cap reason, idempotent per-investment/day accrual, only closed days auto-distributed, net-of-fee milestone and Completed ledger; account.js v=115, ledger-card.js v=38, app.js v=62) |
| Branch | `main` |
| Tag | `latest-published` |
| Cloudflare account ID | `e9df2ba58c4555fd121c9175630770ad` |
| Cloudflare Pages project | `assetpulse-app` |
| Pages deployment | `b8c6c2d8` (2026-12-14 11:48 UTC, production alias assetpulse-app.pages.dev; live `/version.json` stamp `2026.12.14-1147`) |
| Worker (API) | `app` — content-only re-PUT 2026-12-14 11:48 UTC (deployed bundle md5 `d47b680a2588241b3e9c2f110469174e`; bindings/crons preserved); migration `cloudflare/migrations/2026-12-14-accrual-audit.sql` (assetpulse_database) **applied** 11:45 UTC, and `2026-12-14-index-fee-and-capital-source.sql` + `2026-12-14-book-deal-labels.sql` from the prior build. Patch notes in `worker-patches/2026-12-14-accrual-audit.md` |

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
