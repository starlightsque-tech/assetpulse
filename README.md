> ## ⛔ CURRENT PUBLISHED VERSION — DO NOT DOWNGRADE
>
> **Always start from the `latest-published` tag / `main` HEAD and from
> `version.json`.** This repository is the source of the live build at
> <https://assetpulse-app.pages.dev>. Do **not** rebuild from an older tag,
> branch, archive or screenshot: it will roll the app back.
>
> The authoritative record is **`LATEST_VERSION.md`** and **`version.json`** at
> the repository root. Publish with `tools/publish.sh`, which stamps the new
> version automatically.

# AssetPulse

Static web app for AssetPulse (deposits, withdrawals, plans, investor portal,
support chat with the Emran assistant and the guided screen walkthroughs).

Deployed on Cloudflare Pages from this repository. The `/api/*` routes are served
by the project's Pages Functions; this repository holds the static site.

## Admin
- `/admin` — console (Brain Box, Guides, Emran, Knowledge, Telegram bot, …)
- `/admin/train-emran` — Train Emran: Q&A training, failed-answer fixes, .txt
  import, Strict Mode and brain stats.

## Local preview
```bash
python3 -m http.server 8080
```
Pages resolve as `/dashboard`, `/deposit`, `/admin/train-emran`, … and the API
calls need the deployed backend.

## Reliability

- `MULTI-ASSET.md` — multi-asset checkout (5 EVM + TRC-20 + BTC), treasury
  addresses, and the Telegram image reports (`/api/pool/chart.png`).
- `failover-worker/` — D1-overage gateway: snapshot reads, queued writes,
  replay cron. See `failover-worker/README.md`.
- `assets/resilience.js` — browser half of degraded mode, used by `api()`.
- `tools/healthcheck.mjs` — probes worker, plans, performance, news, live video
  and the cron engine (`node tools/healthcheck.mjs`).
- `tools/d1.sh` — D1 backup / verify / restore.
- `tools/failover-test.mjs` — failover test suite (mock KV + upstream).
- `ACTIVATION.md` — current production state and the credential-gated steps
  needed to restore data, re-arm cron and enable the gateway.

## Deploy notes

Pages serves the static app and proxies `/api/*` through the failover gateway
(`FAILOVER_UPSTREAM`), then to the Worker. Unset, the proxy behaves as before.

Pages' GitHub auto-build currently fails at `clone_repo`, so releases are
published by direct upload:

```bash
CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=... tools/deploy-pages.sh
```

The backend Worker source is not in this repository; patches applied to it are
documented in `worker-patches/` and applied with `tools/patch-signup.mjs`.
