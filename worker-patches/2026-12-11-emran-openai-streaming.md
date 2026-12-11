# 2026-12-11 — Emran on OpenAI (streaming), strict screen-control gating, human handoff; daily plan %

Version `2026.12.11-1504` · build `86f6d08` · Pages `assetpulse-app` · Worker `app` (content-only PUT, 33 bindings / 4 crons).

## 1. Provider — OpenAI, server side only

`worker/app-worker.js` (Emran AI engine block):

* `emranAIConfig()` reads D1 `settings` `AI_BASE_URL` / `AI_MODEL` /
  `AI_FALLBACK_MODEL`, with `AI_API_KEY` / `OPENAI_API_KEY` as the Worker
  secret fallback. Defaults: `https://api.openai.com/v1`, `gpt-4o`,
  fallback `gpt-4o-mini`. The design stays provider-agnostic: any
  OpenAI-compatible base URL still works.
* `emranAiUsableKey()` ignores Cloudflare `cf-byok…` placeholder values so a
  placeholder can never be sent as a key (it would 401 on every request and
  disable the deterministic fallback path's clarity).
* `emranAiRequest()` sends `temperature: 0.3`, `max_tokens: 800`, and
  `stream: true` when a delta callback is supplied; the model chain is
  `[AI_MODEL, AI_FALLBACK_MODEL]`, tried in order.
* The key is only ever read server-side. It lives as the Worker secret
  `AI_API_KEY` (set with `wrangler secret put`) and/or the D1 `settings` row.
  Nothing in the site or the repo contains it.

## 2. Streaming endpoint

`POST /api/chat/stream` — SSE pass-through:

* Requires the same session as `/api/chat/message` and `canTransact`.
* Returns `{stream:false, reason:"fallback"}` (JSON) when the request is not a
  general AI-eligible question — a guide is active, a money review is in
  flight, a human has taken over, no key is configured, or the text is a money
  flow / handoff / greeting. `assets/support-dock.js` then calls the existing
  `/api/chat/message` unchanged.
* Otherwise it streams `data: {"delta":"…"}` events, persists the user message
  and the final support message, and closes with
  `data: {"done":true,"caseId":…,"replyId":…,"engine":"ai"}`.
* `emranAiEligible()` still excludes deposit/withdrawal review, reversal,
  dispute status, guides and handoffs, so money flows never reach the model.

`assets/support-dock.js` streams the deltas into the existing typing bubble and
falls back to the JSON route on any error, so behaviour without a key is
identical to before.

## 3. Prompt, knowledge, live facts, memory

* `EM_AI_SYSTEM` is the owner's prompt installed verbatim (index funding,
  P.I.E 70/20/10, the Daily Profit formula, no-guarantee and no-secret rules,
  4–5 bullets, one follow-up question, "never say you are Grok/ChatGPT/Meta AI").
  It contains the owner's Emran/Pulse naming inconsistency; the text was kept
  as instructed and the UI bubble reads "Pulse · Assetpulse support".
* `EM_AI_BUILTIN` carries the platform facts (what AssetPulse is, P.I.E, the
  formula, safety reserve does not guarantee, company operations, the
  create → verify → fund → plan → stay active journey).
* `emranAiLiveData()` injects, at request time: the live `plans` table
  (`plans.daily_rate` is the single source of truth), the published version
  from `version.json` (5-minute cache, settings row as fallback), the
  account's verification/KYC/tier status, its last transactions and its
  tickets — read-only.
* `emranAiHistory()` replays the stored D1 transcript for the user, so
  "what about my share?" resolves to the formula already explained, including
  after a case is resolved.

## 4. Deterministic answers (no key required)

`supportAnswerRaw()` gained exact answers for P.I.E / 70-20-10, the daily
profit formula, "how does AssetPulse work", "what is assetpulse" and the
no-guarantee case, so the live checks pass even when the model is unreachable.

## 5. Screen-control gating

* `guideFlowIntent()` now requires an explicit request to be guided
  ("walk me through", "step by step", "guide me", "how do I…", "where do I…")
  before it offers a walkthrough, and only for deposit, withdrawal, active
  plan, password change or account verification.
* `guideTurn()`'s `wantsWalk` check was tightened the same way, and a normal
  question asked while a walkthrough is active now closes the guide and is
  answered in plain chat instead of advancing a step.

## 6. Human handoff

`handoffTurn()` collects Full Name → Email/Username → Issue (date and amount),
files a real ticket with `fileTicket()`, and confirms
"Thanks [Name], I've logged your ticket. Our team will reply to [Email] within
24 hours." with the livechat button, plus the dispute button when the issue is
a dispute. In-flight money reviews are never abandoned by a handoff request.

## 7. Plan percentage

`assets/app.js` `planCard()` shows `plans.daily_rate` as **Daily ROI** /
**Daily return** instead of daily × duration labelled "Total ROI". Every other
number (duration, min/max, illustrative maturity amount) is unchanged.

## Deploy

`node tools/deploy-worker.mjs` → content-only PUT, 33 bindings / 4 crons
preserved, deployment `7bcb757f-1aaa-40e2-866a-6f1229d9c21f`.
`AI_API_KEY` added with `wrangler secret put`. D1 `settings` moved from
`api.x.ai` / `grok-4` to `api.openai.com/v1` / `gpt-4o` + `gpt-4o-mini`.
Pages publish via the GitHub Actions workflow on push (version
`2026.12.11-1504`).
