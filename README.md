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
