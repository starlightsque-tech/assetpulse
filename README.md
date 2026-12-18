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

## Emran + CrewAI integration

Emran (AssetPulse support worker) has two layers:

1. **Native Worker tool layer** in `worker/app-worker.js` — always on, no extra
   hosting. Tools: `check_account_status`, `escalate_to_admin`, knowledge base.
   Strict rules: account-state questions are grounded in real server-side account
   data; disputes / manual financial overrides / uncertain or out-of-knowledge
   answers create a real ticket + admin notification and tell the investor a human
   admin will follow up. Existing deterministic flows, guides, screen control and
   human handoff are preserved.
2. **CrewAI bridge** — hosted on Cloudflare as Worker `emran-crew`
   (`https://emran-crew.assetpulse.workers.dev`), a JS module worker in
   `emran-crew-worker/` that mirrors the Python service's contract (`GET /health`,
   `POST /handle_offline_chat`, `X-Crew-Secret` auth, OpenAI tool calling with
   Cloudflare Workers AI fallback, tools over a service binding to `app`).
   The original Python CrewAI `Agent`/`Task`/`Crew` FastAPI service remains in
   `emran-crew/`. `CREWAI_URL` on the `app` Worker points at the hosted bridge;
   on error/timeout the Worker falls back to its built-in engine.

Worker secrets/env:
- `CREWAI_BRIDGE_SECRET` — shared secret protecting `/api/internal/crew/*` and
  sent as `X-Crew-Secret` to the bridge. If unset, internal endpoints return 503
  (never open).
- `CREWAI_URL` — bridge base URL (`https://emran-crew.assetpulse.workers.dev`).

Changing the bridge secret (both Workers must match):
```bash
cd emran-crew-worker
printf '%s' "$NEW_SECRET" | npx wrangler secret put CREWAI_BRIDGE_SECRET
# and on the app Worker (keeps bindings/crons):
curl -X PUT "https://api.cloudflare.com/client/v4/accounts/$ACCOUNT_ID/workers/scripts/app/secrets" \
  -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" -H "Content-Type: application/json" \
  -d '{"name":"CREWAI_BRIDGE_SECRET","type":"secret_text","text":"'"$NEW_SECRET"'"}'
```
- `OPEN_AI_KEY` — accepted alias for `OPENAI_API_KEY` / `AI_API_KEY`.
- `CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_API_TOKEN` — optional Cloudflare Workers AI
  provider (`@cf/meta/llama-3.3-70b-instruct-fp8-fast`).

Internal endpoints (require `X-Crew-Secret` or `Authorization: Bearer`):
`POST /api/internal/crew/account-status`, `POST /api/internal/crew/escalate`,
`GET /api/internal/crew/knowledge`. Admin status:
`GET /api/admin/emran-ai` includes `crewai: {url_set, reachable, ...}` and
`POST /api/admin/emran-ai/crewai/test` probes the bridge.

See `emran-crew-worker/README.md` for the hosted Cloudflare Worker bridge,
`emran-crew/README.md` for running the Python bridge locally, and
`API_INTEGRATION.md` for request/response examples.
