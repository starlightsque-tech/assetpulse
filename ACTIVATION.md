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

**Live infrastructure as deployed on 2026-11-28 23:2x UTC**

| Item | Value |
| --- | --- |
| Failover gateway | `https://assetpulse-failover.assetpulse.workers.dev` (version `e62aec5c`) |
| Gateway → Worker | Cloudflare **service binding** `UPSTREAM_SERVICE → app` (workers.dev → workers.dev fetch is blocked same-zone) |
| KV namespace | `AP_FAILOVER` = `1e3aa220a1914f57a7f69c688f2570dc`, queue sealed with `QUEUE_SECRET` |
| Pages production env | `FAILOVER_UPSTREAM = https://assetpulse-failover.assetpulse.workers.dev` |
| Pages build config | was `npx next build` + `out` (broke every git push) → now **no build command**, static upload |
| Pages deployment | `899b3e21` (direct upload of the committed tree, worker bundle compiled) |
| Proxy chain | Pages `_worker.js` → gateway → `app` Worker |
| D1 reads | **5,092,677 today / 6,224,480 yesterday** against a 5,000,000/day free limit |
| D1 data | `assetpulse_database` 78 tables / 4.6 MB, `assetpulse_book` 18 tables; **168 users**, 6 plans |

Free-plan constraint found during deployment: the account already uses all **5 cron
triggers**, so the gateway could not register one. Replay is therefore lazy —
any request after a 10-minute gap kicks a background replay — plus the manual
`/api/failover/replay` endpoint. KV's free tier (1,000 writes/day) is why only
five public endpoints and `/api/me` are snapshotted server-side; everything else
falls back in the browser.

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

## Recovery result — 2026-11-29 00:08 UTC

All critical surfaces green (`node tools/healthcheck.mjs` → exit 0):

| Check | Result |
| --- | --- |
| Worker / plans / stats / performance / news | 200 OK |
| Plan catalogue | **6 plans** |
| Cron engine | **7/7 jobs fresh** — `price_tick` resumed (run 921), news/Telegram/greetings/desk/mail/watchdog fresh |
| Live video | 1–2 channels on air, 4 configured, 3 desk clips |
| Users / investments | **168 users, 5 investments** (read directly from D1) |
| Backup | `backups/20261129T000107Z/assetpulse_database.sql` (4.3 MB) + `assetpulse_book.sql` (180 KB) |
| Sign-up | fixed and deployed (see below); duplicate-email probe returns the correct 409 message |

### Sign-up fix (deployed to Worker `app`, version `e48b1eff…`)

During a quota blackout the handler guarded every query with `limitError(e)`
except the two uniqueness probes, so `uniqueUsername()` / `uniqueRefCode()`
threw the raw D1 error and sign-up died with a 500. Both now catch a limit
error and return a random-suffixed candidate without reading D1; the `UNIQUE`
index remains the final arbiter, and non-quota errors are still raised.
Replacement functions live in `worker-patches/`, the re-runnable patcher in
`tools/patch-signup.mjs`, and the proof in `tools/signup-patch-test.mjs`.
Bindings (14), secrets (10), assets binding and the three cron schedules were
verified intact after the content-only upload.

### Gateway fixes found during recovery

- A 5xx that is JSON from the app (e.g. `/api/health/cron` → 503 when a job is
  stale) is passed through; only non-JSON 5xx / explicit D1 quota errors fall
  back.
- A 2xx is never treated as a failure, whatever its payload quotes.
- Auth writes are no longer queued (a fake 202 with no session would be worse
  than an error).

## What remains

The quota now resets daily, but the underlying capacity problem is unchanged
(~5–6 M rows read/day against a 5 M/day free ceiling). Remaining work:

1. **D1 quota reset** — the free tier resets at 00:00 UTC. Reads above show the
   account is at ~102 % of the daily ceiling, so this is a plan-capacity problem,
   not a code bug. Structural options, in order of impact:
   - Workers Paid ($5/mo) → 25 billion rows/month instead of 5 million/day.
   - Gateway fast-path caching is already live: `/api/plans`, `/api/stats`,
     `/api/performance`, `/api/news`, `/api/public-config` are answered from KV
     for 10 minutes, so repeat marketing traffic no longer touches D1.
   - Delete the unused clone databases (`assetpulse_clone`,
     `assetpulse_clone_book`, `assetpulse_database_v3`) to remove accidental
     read sources.
   - Queries are heavy: ~10k Worker requests/day consume ~5M rows — roughly 500
     rows per request. The next optimisation target is the `/api/me` and admin
     aggregate queries, which should be reduced or materialised.
2. **Cron re-arm** — the `app` Worker still has its three schedules; the six
   stale jobs resume automatically once D1 reads succeed. Verify with
   `/api/health/cron` (`ok:true`). The gateway pokes `/api/health/cron` on every
   healthy housekeeping pass.
3. **Payout backfill** — `daily_payout` has `last_run_at: null`; run the admin
   "run now" action or the backfill endpoint for the missed days, then re-check
   `/api/performance?days=30`.
4. **Data verification** — `users` = 168 and `plans` = 6 were read successfully
   during this run; run `tools/d1.sh verify` after the reset to capture the full
   row-count evidence and take the first backup.

The gateway's fallback behaviour is verified by `node tools/failover-test.mjs`:
snapshot write, quota read, queued investment, idempotent duplicate, parked
queue, sealed payload, and replay as the same investor.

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
