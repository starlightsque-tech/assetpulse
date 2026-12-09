# 2026-12-09 — Emran LLM engine, working Worker-training instructions, new brand icons

Version `2026.12.09-1223` · build `4213d00` · Pages `assetpulse-app` · Worker `app` (content-only PUT).

## 1. Emran now answers from a real LLM (optional, key-driven)

`worker/app-worker.js` — new block above `supportAnswer()`:

* `emranAIConfig(env)` reads D1 `settings` `AI_BASE_URL` / `AI_MODEL` / `AI_API_KEY`
  (30 s cache), falling back to the env secrets `AI_API_KEY` / `OPENAI_API_KEY`.
  Defaults: `https://api.openai.com/v1`, `gpt-4o-mini`.
* `emranAiSystemPrompt()` builds the prompt from the fixed house style (concise,
  professional, never invent balances/dates/policies, never promise payouts,
  hand to a human when unsure) + the ACTIVE `emran_instructions` in priority
  order + `support_knowledge` (admin rows first, 12 000-char cap) + the account
  facts passed into `supportAnswer` (name, visitor/signed-in, case id, agents
  online). Only this static part is cached (30 s); nothing user-specific.
* `emranAiAnswer()` POSTs to `<base>/chat/completions` with a 12 s abort timeout.
  On any failure it logs a short warning (`console.warn`, key scrubbed) and
  returns `null` so the deterministic engine answers exactly as before.
* `supportAnswer()` tries the model FIRST for general questions, then keeps the
  old path. `emranAiEligible()` excludes greetings/acknowledgements, hand-off
  requests, withdrawal/deposit "not received", balance disputes, reversals and
  every `guideFlowIntent` — so the money flows and the guided walkthrough never
  touch the model.

Admin routes (admin-gated, registered in `featureAdminRoutes`):

| Route | Behaviour |
|---|---|
| `GET /api/admin/emran-ai` | base URL, model, `key_set`, `key_source`, masked hint — never the key |
| `POST /api/admin/emran-ai` | save `base_url`, `model`, `api_key` (write-only), `clear_key` |
| `POST /api/admin/emran-ai/test` | one live "ping", returns `ok`, `latency_ms`, `model`, scrubbed error |

`_worker.js` (Pages edge) forwards `/api/admin/emran-ai*` and
`/api/admin/emran-instructions*` explicitly with `cache-control: no-store`; D1
still lives on the Worker, so the Pages and Worker origins behave identically.

## 2. Worker training page — why "add instructions" did nothing

`assets/train-emran.js` shipped the whole desk, but `assets/account.js` never
imported it and never registered `ADMIN_TABS.worker`. The tab existed in the
console, so clicking it called `undefined`, the tab runner caught the TypeError
and rendered the generic "could not load / Retry" card. Nothing was wrong with
the `emran_instructions` table or its routes.

Fix: `import { renderTrainEmran } from './train-emran.js?v=2'` +
`ADMIN_TABS.worker = (panel) => renderTrainEmran(panel)`. The tab now renders:

* **Emran AI engine** — base URL, model, write-only API key ("key set / not set"),
  Save, and Test with latency/error feedback.
* **Do's & don'ts** — add/edit (title, body, optional match keywords, priority),
  enable/disable, reorder (↑/↓ rewrites priority 10, 20, 30…), delete. All rows
  persist to `emran_instructions` and are read by the prompt in task 1.
* The existing brain-training cards (train/fix/delete-learning/settings, bulk
  upload, strict mode) are unchanged and still write to `/api/admin/brain`.

Errors are surfaced with `toast`; admin-only access and `noindex` unchanged.
`account.js` cache version bumped 108 → 109 on all 31 pages.

## 3. Branding

New badge (dark circle, metallic "A", heartbeat crossbar) rebuilt with Pillow:

* `assets/app-icon.png` 512, `assets/icon-192.png` 192, **new** `assets/icon-512.png`,
  `assets/icon-maskable-512.png`, `assets/icon-1024-maskable.png`,
  `assets/apple-touch-icon.png` 180, `assets/favicon.png` 64, `assets/favicon.ico`
  (16/32/48), `assets/favicon.svg` redrawn as a simplified matching mark,
  `assets/assetpulse-logo.jpg` (company picture / legal page).
* `manifest.webmanifest` repaired (192 any, 512 any, 512 + 1024 maskable,
  `theme_color`/`background_color` `#0B0B0D`) and mirrored at
  `assets/manifest.json`; linked on every user-facing page.
* Every `<link rel="icon">` now points at the PNG first (SVG kept as the second
  icon); every `apple-touch-icon` points at the 180 px file.
* Android: all `mipmap-*/ic_launcher(.round/_foreground).png` regenerated,
  `drawable/icon.png`, `drawable-nodpi/splash_logo.png`, adaptive `icon_bg` set
  to `#0B0B0D`.
* `f.apk` was NOT rebuilt — it still carries the previous launcher icon and needs
  a rebuild with `android/build.sh` before the store/APK shows the new badge.

## Proof

`node work/emran-ai-build.mjs && node work/emran-ai-test.mjs` → 7 checks:
no-key path returns the old deterministic answer with zero fetches, provider
error falls back and logs a scrubbed warning, the model wins when configured,
money flows/guides are never AI-eligible, prompt ordering/contents, config
precedence, and the admin routes (save, masked key, ping ok, ping 401 scrubbed).

## Deploy

`tools/deploy-worker.mjs` content-only PUT (32 bindings / 4 crons preserved,
etag `c7864d00…`) then `tools/publish.sh` / GitHub hook for Pages
`2026.12.09-1223`; live icon hash matches the build.
