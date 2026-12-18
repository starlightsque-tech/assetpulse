# AssetPulse Emran CrewAI API Integration

All internal CrewAI endpoints live on the `app` Worker (`https://app.assetpulse.workers.dev`)
and require the shared secret header `X-Crew-Secret: <CREWAI_BRIDGE_SECRET>` (or
`Authorization: Bearer <CREWAI_BRIDGE_SECRET>`). If the Worker env secret is not set,
they return `503` and never open.

## Worker internal endpoints

### `POST /api/internal/crew/account-status`
Request: `{"user_id": 123}` (or `{"email": "investor@example.com"}`).
Response: real account data for that user only — tier, KYC, email verified, status,
balances (WAB, Capital, Bonus, crypto deposit, total), pending deposits, pending
withdrawals, open tickets, recent ledger. `404` if user not found.

### `POST /api/internal/crew/escalate`
Request:
```json
{"user_id": 123, "issue_summary": "Investor disputes a manual adjustment", "priority": "high"}
```
`priority`: `low | normal | high | urgent`. Creates a real row in `tickets` with
`reason='crewai_escalation'` (plus admin notification/email/Telegram hooks via the
existing ticket mechanism) and returns `ticket_id`, `ticket_ref`, `case_id`, `priority`.

### `GET /api/internal/crew/knowledge`
Returns live `support_knowledge` entries, active `emran_instructions`, built-in
platform facts and system prompt text. The Python bridge merges this with its bundled
`assetpulse_rules.md`.

## Hosted Cloudflare Worker bridge (`emran-crew-worker/`)

Deployed at **`https://emran-crew.assetpulse.workers.dev`** (Worker name
`emran-crew`, account `e9df2ba58c4555fd121c9175630770ad`). It exposes the same
contract as the Python bridge:

- `GET /health` → `{ok, service, crewai_available, runtime: "cloudflare-worker", llm_configured, provider, model, worker_url, secret_configured}`
- `POST /handle_offline_chat` (header `X-Crew-Secret`) body:
  `{"user_id": 123, "user_message": "...", "conversation_history": []}`
  → `{reply, tools_used, escalated, ticket_id, ticket_ref, source: "crewai", provider, model}`
  Returns `503` if `CREWAI_BRIDGE_SECRET` is unset, `401` if the header is
  missing/wrong, `503 {"code":"NO_LLM_KEY"}` if no LLM provider is configured.

Implementation notes:
- JS module worker (`emran-crew-worker/worker.js`), rules bundled from
  `emran-crew-worker/assetpulse_rules.md` and merged with live
  `GET /api/internal/crew/knowledge`.
- OpenAI-compatible chat completions with tool calling (`check_account_status`,
  `escalate_to_admin`, `knowledge_base`). If OpenAI fails (e.g. quota/billing),
  it falls back to Cloudflare Workers AI (`@cf/meta/llama-3.3-70b-instruct-fp8-fast`,
  via `CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_API_TOKEN` or the `AI` binding).
- Tool HTTP calls go through the `ASSETPULSE` service binding to Worker `app`
  (plain same-zone `fetch` to `*.assetpulse.workers.dev` returns Cloudflare 1042).
- Worker secrets: `CREWAI_BRIDGE_SECRET`, `OPENAI_API_KEY`,
  `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN`; vars: `ASSETPULSE_API_URL`,
  `OPENAI_MODEL`.

Rotate the shared secret on both Workers (never commit it):
```bash
cd emran-crew-worker
printf '%s' "$NEW_SECRET" | npx wrangler secret put CREWAI_BRIDGE_SECRET
curl -X PUT "https://api.cloudflare.com/client/v4/accounts/$ACCOUNT_ID/workers/scripts/app/secrets" \
  -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" -H "Content-Type: application/json" \
  -d '{"name":"CREWAI_BRIDGE_SECRET","type":"secret_text","text":"'"$NEW_SECRET"'"}'
```

The `app` Worker has `CREWAI_BRIDGE_SECRET` (same value) and `CREWAI_URL`
(`https://emran-crew.assetpulse.workers.dev`) set as `secret_text` bindings.

## Python CrewAI bridge (`emran-crew/`)

- `GET /health` → `{ok, service, crewai_available, llm_configured, provider, model}`
- `POST /handle_offline_chat` (header `X-Crew-Secret`) body:
  `{"user_id": 123, "user_message": "...", "conversation_history": []}`
  → `{reply, tools_used, escalated, ticket_id, ticket_ref, source: "crewai", provider, model}`
  Returns `503 {"code":"NO_LLM_KEY"}` if no LLM provider env is configured.

Provider env precedence: `CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_API_TOKEN` (Workers AI
OpenAI-compatible endpoint
`https://api.cloudflare.com/client/v4/accounts/<id>/ai/v1`, model
`@cf/meta/llama-3.3-70b-instruct-fp8-fast`) → `OPENAI_API_KEY` (`gpt-4o-mini`) →
`GROQ_API_KEY`.

## Worker native tool layer

`worker/app-worker.js` implements the same CrewAI decision rules without the Python
bridge: `/api/chat/message`, guest chat and `/api/chat/stream` fallback ground
account-state replies in real account data (`check_account_status`), escalate
disputes/manual overrides/uncertain/out-of-KB answers via `escalate_to_admin`, and
route eligible turns to `CREWAI_URL` when configured (short timeout, automatic
fallback to the built-in engine). `GET /api/admin/emran-ai` exposes
`crewai: {url_set, url_hint, secret_set, reachable, status, checked_at}`;
`POST /api/admin/emran-ai/crewai/test` forces a reachability probe.
