# Emran CrewAI Bridge (AssetPulse)

> **Cloudflare Worker mirror (live):** `emran-crew-worker/` implements the same
> API contract as a Cloudflare Worker and is deployed at
> <https://emran-crew.assetpulse.workers.dev>. Cloudflare Workers cannot run the
> full Python CrewAI package reliably (native dependencies), so the hosted bridge
> uses OpenAI-compatible tool calling with a Cloudflare Workers AI fallback and
> the same strict decision rules. The Python FastAPI service below remains the
> reference implementation and can be run on any container/VM host.

A small FastAPI service that runs the AssetPulse support worker **Emran** with a
real [CrewAI](https://github.com/crewAIInc/crewAI) `Agent` / `Task` / `Crew`,
wired to the AssetPulse Worker internal endpoints and an OpenAI-compatible LLM.

The Cloudflare Worker also has a native CrewAI-style tool layer (`check_account_status`,
`escalate_to_admin`, knowledge base + deterministic decision rules), so Emran keeps
working if this bridge is not hosted. When `CREWAI_URL` is set on the Worker, eligible
offline support turns are routed here first and fall back to the built-in engine on
error or timeout.

## Files
- `crew.py` — CrewAI agent, strict decision rules, tools over HTTP to the Worker.
- `server.py` — FastAPI: `GET /health`, `POST /handle_offline_chat`.
- `assetpulse_rules.md` — bundled knowledge base (balances model, deposits/withdrawals,
  asset reversal, upgrades/credibility, cards, loans, referrals, KYC, support handoff).
- `test_local.py` — no-network tests for imports, provider config, tool request shapes.
- `requirements.txt`, `Dockerfile`, `.env.example`.

## Configuration
Copy `.env.example` to `.env` (or set environment variables in your host):

| Variable | Purpose |
| --- | --- |
| `ASSETPULSE_WORKER_URL` | Worker base URL (default `https://app.assetpulse.workers.dev`) |
| `CREWAI_BRIDGE_SECRET` | Shared secret; sent as `X-Crew-Secret` to the Worker and required on incoming `POST /handle_offline_chat` |
| `CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_API_TOKEN` | Workers AI provider (OpenAI-compatible `https://api.cloudflare.com/client/v4/accounts/<id>/ai/v1`, model `@cf/meta/llama-3.3-70b-instruct-fp8-fast`) |
| `OPENAI_API_KEY` | OpenAI fallback (`gpt-4o-mini` by default) |
| `GROQ_API_KEY` | Groq fallback |
| `BRIDGE_API_SECRET` | Optional separate incoming secret (defaults to `CREWAI_BRIDGE_SECRET`) |

Provider precedence: Cloudflare Workers AI → OpenAI → Groq. If none is set,
`POST /handle_offline_chat` returns a clear `503` JSON (`code: NO_LLM_KEY`) rather
than crashing. Never commit real secrets.

## Run locally
```bash
cd emran-crew
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
export CREWAI_BRIDGE_SECRET=your-shared-secret
export ASSETPULSE_WORKER_URL=https://app.assetpulse.workers.dev
export CLOUDFLARE_ACCOUNT_ID=... CLOUDFLARE_API_TOKEN=...   # or OPENAI_API_KEY / GROQ_API_KEY
uvicorn server:app --host 0.0.0.0 --port 8000
```

Docker:
```bash
docker build -t assetpulse-emran-crew .
docker run --rm -p 8000:8000 --env-file .env assetpulse-emran-crew
```

## API
`GET /health` (public):
```json
{"ok":true,"service":"assetpulse-emran-crewai-bridge","crewai_available":true,"llm_configured":true,"provider":"cloudflare"}
```

`POST /handle_offline_chat` (header `X-Crew-Secret: <CREWAI_BRIDGE_SECRET>`):
```json
{"user_id": 123, "user_message": "What is my balance?", "conversation_history": []}
```
Response:
```json
{"reply": "...", "tools_used": ["check_account_status"], "escalated": false, "ticket_id": null, "source": "crewai"}
```

## Tools (real HTTP calls to the Worker)
- `check_account_status(user_id)` → `POST /api/internal/crew/account-status`
  returns tier, KYC, email verified, balances, pending deposits/withdrawals, open tickets,
  recent ledger.
- `escalate_to_admin(user_id, issue_summary, priority)` → `POST /api/internal/crew/escalate`
  creates a real support ticket + admin notification and returns `ticket_id` / `ticket_ref`.
- `knowledge_base(query)` → merges `assetpulse_rules.md` with live
  `GET /api/internal/crew/knowledge` (admin Brain Box / knowledge edits and operator
  instructions).

## Tests
```bash
cd emran-crew
python3 -m py_compile crew.py server.py test_local.py
python3 test_local.py
```
`test_local.py` uses no network and no real LLM key. If FastAPI's TestClient is
installed it also checks auth (missing secret 503 / wrong secret 401) and the clear
`503 NO_LLM_KEY` response.

## Deploying the Worker side
The Worker must have `CREWAI_BRIDGE_SECRET` set (shared with this service). Optionally
set `CREWAI_URL` to this service's public base URL and restart/redeploy the Worker;
then `GET /api/admin/emran-ai` shows `crewai: {url_set, reachable, ...}`. The Worker
works without this service using its native CrewAI-style tool layer.

> Note: the hosted Cloudflare Worker bridge lives in `../emran-crew-worker/` and
> is live at <https://emran-crew.assetpulse.workers.dev>. To rotate its shared
> secret, run `printf '%s' "$NEW_SECRET" | npx wrangler secret put CREWAI_BRIDGE_SECRET`
> in `emran-crew-worker/` and update `CREWAI_BRIDGE_SECRET` on the `app` Worker
> with the same value. The Python service needs separate hosting if you prefer
> to run real CrewAI; the Worker native path needs no extra hosting.
