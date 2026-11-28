# Failover gateway — D1 overage runbook

The Assetpulse Worker owns D1 (`assetpulse_database` + `assetpulse_book`). D1 has
a hard daily row-read / row-write allowance. When it is spent, *every* query
fails: sign-in, `/api/me`, plans, the trade desk, the admin console and the cron
engine all go down together — which is exactly the state `/api/health/cron`
reports when `last_run_at` is `null` and `/api/plans` returns `plans: []`.

This worker sits in front of the Worker and keeps the product usable:

| Upstream state | Reads (GET) | Writes (POST) |
| --- | --- | --- |
| healthy | proxied, then snapshotted to KV | proxied |
| D1 quota / 429 / 5xx / timeout | last good snapshot (`x-ap-fallback: snapshot`) | queued in KV, `202 {queued:true,ticket}` |
| cron, D1 healthy | — | queue replayed in order, then public snapshots refreshed |

## What is protected

* Plan activation (`/api/invest`)
* Stock investing (`/api/stocks/buy`, `/api/stocks/sell`)
* Deposits, withdrawals, transfers, conversion
* Support chat, the Embrain brain (`/api/admin/*`), knowledge base,
  suggestions, KYC, push subscriptions, newsletter
* The trade portal and every account screen, which read `/api/me`,
  `/api/plans`, `/api/performance`, `/api/stocks`

Admin payloads are **never** snapshotted (they can contain investor data).
Sign-in and sign-up are deliberately not queued — an outage returns a clear
error instead of a fake success with no session.

## Safety properties

* Snapshots are keyed per session (`priv:<sha256(cookie)>`) so one investor's
  data can never be served to another.
* Every queued write carries the browser's `x-ap-idem` key; the gateway
  de-duplicates on it and forwards it upstream, so a retry or replay cannot
  double-charge an investment.
* Queue records are sealed with AES-GCM when `QUEUE_SECRET` is set, so KV never
  holds a plaintext session cookie.
* Queue items expire after 7 days; after 8 failed replays they move to
  `dead:q:*` (30 days) for inspection.
* `/api/failover/status` exposes queue depth only — no user data.

## Deploy

```bash
cd failover-worker
npm install -g wrangler            # or: npx wrangler@latest …
wrangler login                     # or set CLOUDFLARE_API_TOKEN + CLOUDFLARE_ACCOUNT_ID

wrangler kv namespace create AP_FAILOVER
# copy the returned id into wrangler.toml ([[kv_namespaces]] id)

wrangler secret put QUEUE_SECRET   # long random string
wrangler deploy
```

Then point Pages at it — **one** of:

1. Pages → Settings → Environment variables → add
   `FAILOVER_UPSTREAM = https://assetpulse-failover.<account>.workers.dev`
   (the checked-in `_worker.js` already honours it), or
2. Cloudflare route: `app.assetpulse.workers.dev/api/*` → gateway, with the
   gateway's `UPSTREAM` pointing at the real Worker hostname.

Verify:

```bash
curl -s https://assetpulse-failover.<account>.workers.dev/api/failover/status
curl -sI https://app.assetpulse/.../api/plans | grep x-ap-
```

## Deployment reality (2026-11-28)

Deployed at `https://assetpulse-failover.assetpulse.workers.dev` with
`UPSTREAM_SERVICE → app` (service binding) and KV `AP_FAILOVER` =
`1e3aa220a1914f57a7f69c688f2570dc`.

This account is on the Workers free plan, which allows **5 cron triggers per
account and all five are used**, so the gateway could not register `*/5`. Replay
therefore runs lazily: the first request after a 10-minute gap triggers a
background replay (guarded by `state:last_housekeeping`), and
`GET /api/failover/replay` runs it on demand. If the plan is upgraded, re-add:

```toml
[triggers]
crons = ["*/5 * * * *"]
```

## Cron (when a trigger is available)

The handler:

1. probes the upstream health path,
2. parks the queue while D1 is still over quota,
3. replays up to 40 queued writes with exponential backoff,
4. refreshes the public snapshots (`plans`, `stats`, `news`, `news/live`,
   `news/video`, `performance`, `public-config`, `reviews`),
5. pokes the upstream cron endpoint (`/api/health/cron`) so payout, price tick,
   news desk and Telegram desk resume.

## Local test

`node ../tools/failover-test.mjs` exercises the whole path against a mock KV and
a mock upstream: snapshot write, quota read, queued investment, idempotent
duplicate, parked queue, sealed payload, replayed investment.
