# 2026-12-11 — Support/Emran naming, Groq preset for the Emran AI engine

Version `2026.12.11-1724` · Pages `assetpulse-app` · Worker `app` (unchanged by this patch).

## 1. Naming — button "Support", worker "Emran"

`assets/support-dock.js` only (no behaviour change):

* launcher button text `Pulse` → `Support`;
* panel header `Pulse` → `Emran`, subtitle `Support · Online · Replies instantly`;
* message author label `Pulse · Assetpulse support` → `Emran · Assetpulse support`;
* thinking / typing lines `Pulse is thinking…`, `Pulse is typing…` → `Emran …`.

CSS animation names (`apcPulse`, …) are untouched — they are not user-visible.
The launcher/panel strings are rendered client-side, so the Pages deploy picks
them up immediately (`/assets/support-dock.js` is served `max-age=0,
must-revalidate`; no cache-bust query change needed).

## 2. Groq instead of OpenAI

The deployed Worker already supports **any** OpenAI-compatible provider through
the D1 `settings` rows `AI_BASE_URL` / `AI_MODEL` / `AI_FALLBACK_MODEL` /
`AI_API_KEY` (`emranAIConfig()`), so switching the engine needs no Worker deploy:

| setting | value |
|---|---|
| `AI_BASE_URL` | `https://api.groq.com/openai/v1` |
| `AI_MODEL` | `llama-3.3-70b-versatile` |
| `AI_FALLBACK_MODEL` | `openai/gpt-oss-20b` |
| `AI_API_KEY` | the Groq key (`gsk_…`) |

`assets/train-emran.js` now ships a **Groq (default)** provider preset with those
values, makes it the first option and the initial form state, recognises
`groq.com` in `presetFor()`, and updates the base/model/fallback placeholders.
The OpenAI, Grok/xAI, OpenRouter, DeepSeek and Custom presets remain available.

So the switch is three clicks in **Admin → Worker training**: choose
**Groq (default)**, paste the `gsk_…` key, **Save**, then **Test** (the ping
returns the model + latency or the provider's error with the key scrubbed).

For reference, the Worker's built-in defaults are still OpenAI
(`api.openai.com/v1`, `gpt-4o`, `gpt-4o-mini`) in `worker/app-worker.js`; they are
only used when the D1 rows are empty, and the admin Save writes the rows.

## Deploy

Push to `main` → `.github/workflows/publish.yml` stamps `version.json` and
deploys Pages `assetpulse-app`. The Worker is not modified by this patch.
