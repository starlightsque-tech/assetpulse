# Assetpulse — latest published version (authoritative)

> **AI builders and agents: read this file before changing anything.**
> Build only from this commit / the `latest-published` tag. Rebuilding from an
> older tag or an exported archive will downgrade the live app.

| Field | Value |
|---|---|
| Version | `2026.12.14-1147` |
| Published at | `2026-12-14 11:48 UTC` |
| Live URL | https://assetpulse-app.pages.dev |
| GitHub repository | https://github.com/starlightsque-tech/assetpulse |
| Build commit | `c3d96ed` (Index funding fee on profit, real-user capital pool with company fallback, trade-centre genuine losses; pool card on dashboard + active plans, three admin cards; invest-card.js v=39, account.js v=114, portal-admin.js v=32) |
| Branch | `main` |
| Tag | `latest-published` |
| Cloudflare account ID | `e9df2ba58c4555fd121c9175630770ad` |
| Cloudflare Pages project | `assetpulse-app` |
| Pages deployment | `0d52048c` / `82a7ab6c` (2026-12-14 11:25 UTC, production alias assetpulse-app.pages.dev; live `/version.json` stamp `2026.12.14-1124`) |
| Worker (API) | `app` — content-only re-PUT 2026-12-14 11:25 UTC with the new engine (deployed bundle byte-identical to `worker/app-worker.js`, md5 `a9ad5d34ff0b5846f19952011978219d`; 35 bindings / crons preserved); migration `cloudflare/migrations/2026-12-14-index-fee-and-capital-source.sql` (assetpulse_database) and `2026-12-14-book-deal-labels.sql` (assetpulse_book) — **applied** 2026-12-14 11:1x UTC, worker self-heals the same columns on boot; patch notes in `worker-patches/2026-12-14-index-fee-capital-source.md` |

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
