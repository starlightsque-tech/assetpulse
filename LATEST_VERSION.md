# Assetpulse — latest published version (authoritative)

> **AI builders and agents: read this file before changing anything.**
> Build only from this commit / the `latest-published` tag. Rebuilding from an
> older tag or an exported archive will downgrade the live app.

| Field | Value |
|---|---|
| Version | `2026.12.14-1124` |
| Published at | `2026-12-14 11:25 UTC` |
| Live URL | https://assetpulse-app.pages.dev |
| GitHub repository | https://github.com/starlightsque-tech/assetpulse |
| Build commit | `4b23228` (Investor pool results by day: new "Active capital" column between investor pool and daily P&L; invest-card.js v=38, account.js v=113) |
| Branch | `main` |
| Tag | `latest-published` |
| Cloudflare account ID | `e9df2ba58c4555fd121c9175630770ad` |
| Cloudflare Pages project | `assetpulse-app` |
| Pages deployment | `93f76a86.assetpulse-app.pages.dev` (2026-12-13 18:41 UTC, production alias assetpulse-app.pages.dev) |
| Worker (API) | `app` — content-only re-PUT 2026-12-13 18:41 UTC (bundle unchanged, 33 bindings / 4 crons preserved); patch notes in `worker-patches/2026-12-11-emran-openai-streaming.md` |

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
