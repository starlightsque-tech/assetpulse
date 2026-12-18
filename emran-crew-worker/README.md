# Emran CrewAI Bridge — Cloudflare Worker

Cloudflare Worker mirror of `../emran-crew/` (Python FastAPI). Hosted at
**https://emran-crew.assetpulse.workers.dev**.

Cloudflare Workers cannot run the full Python CrewAI package reliably (native
dependencies), so this Worker implements the same HTTP contract, strict Emran
decision rules, and tool layer directly in JavaScript:

- `GET /health` → `{ok, service, runtime: "cloudflare-worker", llm_configured, provider, model, worker_url, secret_configured}`
- `POST /handle_offline_chat` (header `X-Crew-Secret: <CREWAI_BRIDGE_SECRET>`)
  body `{"user_id": 123, "user_message": "...", "conversation_history": []}`
  → `{reply, tools_used, escalated, ticket_id, ticket_ref, source: "crewai", provider, model}`
  - `503` if `CREWAI_BRIDGE_SECRET` is not configured on the Worker
  - `401` if the header is missing or wrong
  - `503 {"code":"NO_LLM_KEY"}` if no LLM provider is configured

## Tools and LLM

- LLM: OpenAI-compatible chat completions with tool calling via `OPENAI_API_KEY`
  (`gpt-4o-mini` by default). Fallback to Cloudflare Workers AI
  `@cf/meta/llama-3.3-70b-instruct-fp8-fast` via `CLOUDFLARE_ACCOUNT_ID` +
  `CLOUDFLARE_API_TOKEN` or the `AI` binding when OpenAI fails.
- Tools: `check_account_status(user_id)`, `escalate_to_admin(user_id, issue_summary, priority)`,
  `knowledge_base(query)`. They call the `app` Worker internal endpoints
  (`/api/internal/crew/account-status`, `/escalate`, `/knowledge`) with
  `X-Crew-Secret`. Tool requests go through the `ASSETPULSE` service binding
  because same-zone Worker-to-Worker `fetch()` is blocked by Cloudflare (1042).
- Knowledge: bundled `assetpulse_rules.md` merged with live Worker knowledge and
  operator instructions.
- Guards mirror `crew.py`: disputes/manual overrides/uncertain answers are
  escalated with a real ticket reference; account-state questions are grounded
  in `check_account_status`; replies stay brief and polite.

## Deploy

```bash
cd emran-crew-worker
CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=e9df2ba58c4555fd121c9175630770ad npx wrangler deploy
```

Secrets (set with `npx wrangler secret put <NAME>`; never commit):

| Secret / Var | Purpose |
| --- | --- |
| `CREWAI_BRIDGE_SECRET` | Shared secret; must match the `app` Worker value |
| `OPENAI_API_KEY` | OpenAI chat completions key |
| `CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_API_TOKEN` | Workers AI fallback provider |
| `ASSETPULSE_API_URL` (var) | Default `https://app.assetpulse.workers.dev` |
| `OPENAI_MODEL` (var) | Default `gpt-4o-mini` |

## Change the shared secret

Update both Workers with the same value (do not commit it):

```bash
cd emran-crew-worker
printf '%s' "$NEW_SECRET" | npx wrangler secret put CREWAI_BRIDGE_SECRET
curl -X PUT "https://api.cloudflare.com/client/v4/accounts/$ACCOUNT_ID/workers/scripts/app/secrets" \
  -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" -H "Content-Type: application/json" \
  -d '{"name":"CREWAI_BRIDGE_SECRET","type":"secret_text","text":"'"$NEW_SECRET"'"}'
```
