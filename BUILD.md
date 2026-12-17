# Rebuild Assetpulse from this source

**Version:** 2026.12.02-2002 · **Build commit:** fe02969 · **Live:** https://assetpulse-app.pages.dev

## 1. Prerequisites
- Node 20+, npm, `wrangler` (via npx)
- Cloudflare account `e9df2ba58c4555fd121c9175630770ad`, Pages project `assetpulse-app`
- API Worker `app` with its bindings (D1 `DB`, `BOOK_DB`, KV `CACHE`, DATABASE_URL secret (PgBouncer + postgres.js),
  plus the existing secrets). **Secrets are not in this archive** — set them in Cloudflare:
  `SESSION_SECRET`, `NEWS_API_KEY`, `TELEGRAM_BOT`, `BREVO`, `AUTOSEND_API_KEY`,
  `AWS_*` (R2), `FINNHUB_KEY`, `VAPID_*`, `TERMII`, `ELEVENLABS_API_KEY`, `NEON_*` (legacy).

## 2. Publish the site
```bash
export CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=e9df2ba58c4555fd121c9175630770ad
tools/publish.sh          # stamps version.json, then uploads to Pages
```
The site publishes to `https://assetpulse-app.pages.dev`. Never deploy an older
tag or archive over it.

## 3. API Worker
`worker/app-worker.js` is the deployed bundle (postgres.js is bundled in; it
connects directly to PostgreSQL through PgBouncer using the `DATABASE_URL`
secret). Patch notes are in `worker-patches/`.

Set the secret once, then deploy:
```bash
export CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=e9df2ba58c4555fd121c9175630770ad
npx wrangler secret put DATABASE_URL --config worker/wrangler.toml
npx wrangler deploy --config worker/wrangler.toml
# or, content-only and binding-preserving:
node tools/deploy-worker.mjs
```
`worker/wrangler.toml` keeps the `DB` / `BOOK_DB` D1 bindings, `CACHE` KV and
the schedules `0 * * * *`, `*/10 * * * *`, `*/30 * * * *`, `*/5 * * * *`, and
enables `nodejs_compat` (required by postgres.js). Do not deploy before
`DATABASE_URL` is set.

## 4. Version record
`version.json` drives Admin → Site version (refreshes every 60s). `LATEST_VERSION.md`
is the human/agent record. Move the pin after every publish:
```bash
git tag -f -a latest-published -m "Assetpulse latest published build <version>"
git push -f origin latest-published
```

## 5. Do not
- Do not rebuild from an older tag, branch, ZIP or screenshot.
- Do not delete `assets/video/*` — those are the real media files.
- Do not change the database binding without migrating the live data.

## 6. Automatic publishing (GitHub Actions)

`.github/workflows/publish.yml` runs on every push to `main`:
stamp `version.json` → deploy to Cloudflare Pages → commit the stamped record →
update `LATEST_VERSION.md` → move `latest-published` (and `v<version>`).

Add these **repository secrets** (Settings → Secrets and variables → Actions):

| Secret | Value |
|---|---|
| `CLOUDFLARE_API_TOKEN` | token with *Cloudflare Pages: Edit* on account `e9df2ba58c4555fd121c9175630770ad` |
| `CLOUDFLARE_ACCOUNT_ID` | `e9df2ba58c4555fd121c9175630770ad` |

The workflow uses the built-in `GITHUB_TOKEN` (contents: write) to push the
stamped commit and tags. Do not run a second publisher for the same push.
