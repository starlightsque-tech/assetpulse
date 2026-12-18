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
