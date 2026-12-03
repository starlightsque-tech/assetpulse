# Company mail studio (2026-12-03)

Admin → **Email studio** now composes real company mail instead of pasting raw
HTML into a textarea.

## What changed in `worker/app-worker.js`

| Area | Change |
| --- | --- |
| Copy buttons | `<table data-ap-copy="BASE64URL(text)">` blocks in the body are rewritten at send time: the text is stored in `mail_copy` under a token and the button becomes `https://<site>/copy?c=<token>`. `GET /api/copy/:token` returns the text; `copy.html` copies it on click with a clipboard fallback. |
| Headline + signature | `POST /api/admin/email` accepts `headline` and `signature`; the headline renders as the mail's `h1` and the signature sits above the footer rule. |
| Sender identity | `POST /api/admin/mail/identity` stores `mail_from`, `mail_from_name`, `mail_reply_to`, `mail_reply_to_name`, `mail_signature`, `mail_accent`, `mail_brand_logo`. Mail always leaves with From "Assetpulse" and Reply-to "Assetpulse Team". |
| Sender resolution | `apBestSender()` resolves an address Brevo has authenticated (domain verified + authenticated) and caches the answer for an hour. This is what stops Brevo rewriting the From to `*.brevosend.com`; unverified senders cannot be fixed in code. |
| Sender tools | `GET /api/admin/mail/senders` (verified senders, domains, advice), `POST /api/admin/mail/autofix` (pick the authenticated sender), `POST /api/admin/mail/asset` (image upload), `POST /api/admin/mail/test` (test to the signed-in admin). |
| Card sample | `/api/cards` now returns `sample_url` (KV-backed `/api/card-sample` once uploaded, built-in artwork otherwise), so the admin-uploaded physical card picture shows on `card.html`. |
| Test sends | Admin mail can be sent as a test without touching the user list. |

Client: `assets/mail-studio.js` (new), `assets/account.js` ADMIN_TABS.email delegates
to it, `copy.html` (new) is the copy landing page.

## Known limit

Gmail/Outlook always display the sender **address** in the expanded From line.
Only the display name is controllable: it reads "Assetpulse". To remove the
`brevosend.com` address, the sending domain must be authenticated in Brevo
(Senders & IP → Domains, DKIM/SPF records) — the studio shows the status and the
Fix From automatically button picks the authenticated address.
