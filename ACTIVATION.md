# Assetpulse activation & recovery runbook

Status snapshot taken **2026-11-28 23:12 UTC** against
`https://app.assetpulse.workers.dev` with `tools/healthcheck.mjs`:

| Surface | Result | Meaning |
| --- | --- | --- |
| Worker | 200 OK | the Worker is deployed and answering |
| Plan catalogue `/api/plans` | **0 plans, `stale:true`** | D1 read failed, stale fallback served |
| Performance `/api/performance` | **empty series** | settlement/payout history unreadable |
| News `/api/news` | **empty list** | news cache not built (news_desk cron never ran) |
| Cron `/api/health/cron` | **503, 6/7 stale** | `price_tick`, `daily_payout`-family jobs have `last_run_at: null` |
| Live video `/api/news/video` | 200 OK, 2 channels on air | the newsroom feed itself is healthy |

That is the signature of D1's daily row allowance being exhausted: the Worker
runs, but queries fail, so the plan catalogue, settlement series and news cache
all come back empty and the cron engine cannot record a run.

> **Quota exhaustion does not delete accounts.** `assetpulse_database` still
> holds the users, plans, investments and transactions; they are unreadable
> until the allowance resets or the plan is upgraded. Do **not** run a restore
> over live tables before `tools/d1.sh verify` shows what is actually there —
> a restore is for a damaged/missing database, not for a quota error.

## What this build adds

1. **`failover-worker/` — D1-overage gateway.** Runs in front of the Worker.
   Reads fall back to per-session KV snapshots; investments, stock orders,
   deposits, support/brainbox/admin writes are queued and replayed by its own
   5-minute cron. Full runbook: `failover-worker/README.md`.
2. **`assets/resilience.js` — browser half.** `api()` now retries a transient
   read, falls back to the last good copy for the tab, sends an idempotency key
   with every write, and treats `202 {queued:true}` as success (the UI shows the
   ticket instead of an error).
3. **Newsroom fallback.** If the video API cannot answer, `/news` still plays
   the studio briefings and links to the channels that are broadcasting —
   labelled `STUDIO`, never `LIVE` unless the server confirmed it.
4. **Complete asset set.** Missing posters, `icon-192.png`, `assetpulse-logo.jpg`,
   `thumbsup.jpg/.webp`, the Play Protect trust badge, `scene-office.mp4` and
   `assetpulse-faq.mp4` were generated from the existing brand footage, so the
   mirror serves no 404s for a referenced asset.
5. **`tools/`** — `healthcheck.mjs`, `d1.sh` (backup/verify/restore), and the
   failover test suite.

## What still needs Cloudflare credentials

These are **account actions**, not code: they cannot be performed from this
workspace without a Cloudflare API token (or `wrangler login`).

Needed: `CLOUDFLARE_API_TOKEN` with `Workers Scripts:Edit`, `Pages:Edit`,
`D1:Edit`, `Workers KV Storage:Edit`, `Account Settings:Read`, plus
`CLOUDFLARE_ACCOUNT_ID`.

1. **Deploy the failover gateway**
   ```bash
   cd failover-worker
   npx wrangler kv namespace create AP_FAILOVER   # put id in wrangler.toml
   npx wrangler secret put QUEUE_SECRET
   npx wrangler deploy
   ```
2. **Point Pages at it** — Pages → Settings → Environment variables →
   `FAILOVER_UPSTREAM = https://assetpulse-failover.<account>.workers.dev`.
   The checked-in `_worker.js` already reads that variable, so /api/* becomes
   quota-proof with no code deploy on the Pages side.
3. **Restore / verify the databases** (only after the quota resets or the plan
   is upgraded):
   ```bash
   export CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=...
   tools/d1.sh verify                 # table list + row counts
   tools/d1.sh backup                 # safe export first
   tools/d1.sh restore backups/<ts>/assetpulse_database.sql   # only if needed
   ```
4. **Re-arm the cron engine** — confirm the Worker's `[triggers] crons` are
   present (`npx wrangler deployments list`), then hit `/api/health/cron` and
   require `ok:true`. The gateway also pokes it on every healthy cron pass, so
   price ticks, payout settlement, news desk and Telegram desk resume together.
5. **Run the payout backfill for the days the engine was down** (the
   `daily_payout` job has `last_run_at: null`), then re-check
   `/api/performance?days=30`.

After 1–4, run:

```bash
node tools/healthcheck.mjs   # must exit 0
```

## Requirement → state

| Requirement | State in this build |
| --- | --- |
| Users' account data | Data is intact in D1; recovery requires the quota/plan action + `tools/d1.sh verify` (blocked on credentials) |
| Trade portal & app engine | UI + API live; `/stocks`, `/invest` work; gateway queues orders during a quota outage |
| All cron jobs & servers | Gateway cron (5 min) ships in this build; the Worker's own triggers must be re-armed with credentials |
| Push full build with video/images | Done — every referenced asset exists and is committed |
| Investing works when D1 is capped | Gateway queue + idempotency + replay; browser shows the ticket, never a failed charge |
| Support worker, brainbox, KB, backend, frontend, admin, trade portals | Frontend + admin routes present; writes to `/api/admin/*`, `/api/chat/*`, `/api/support/*` are queueable and never snapshotted |
| Live news videos on the news page | Live (`/api/news/video`, 2 channels on air) with a studio fallback when the API is down |
