# Admin mail delivery fix (2026-12-04)

Admin email was accepted by Brevo and then silently dropped. Brevo's event log
showed the reason for every recent send:

> Sending has been rejected because the sender you used
> `support@assetpulse.com` is not valid. Validate your sender.

Brevo returns `201` for that request, so `email_log` recorded "accepted" and the
admin studio reported success while nothing reached the inbox.

## What changed in `worker/app-worker.js`

| Area | Change |
| --- | --- |
| `apMailSenders()` (new) | Resolves the account's senders and authenticated domains once, cached 10 minutes in `mail_senders_cache`. It returns `authed` (senders on a verified+authenticated domain — Brevo validates every sender on such a domain automatically) and `active` (senders explicitly verified in the account). |
| `mail()` From | The configured `mail_from` is used only when Brevo will accept it. Otherwise the send falls back to an `authed` sender, then to a verified `active` sender. This is the actual fix: an unvalidated From made Brevo reject the message after accepting the API call. |
| `mail()` result | Returns `sender`, `senderValidated` and `replyTo` so the studio can show what really went out. |
| `POST /api/admin/mail/test` | Reports the sender address used, not just "sent". |

## Current state of the Brevo account

- `assetpulse.com` is **not authenticated** in the Brevo account the Worker uses
  (`/v3/senders/domains` returns it unverified), so `support@assetpulse.com`
  cannot be the From yet.
- The account's verified sender is `assetpulse-zite@hotmail.com`, which is what
  mail leaves from until the domain is activated.
- The DNS records Brevo asks for exist only in a Cloudflare zone that is still
  `pending` in this account; `assetpulse.com` is served by a different
  Cloudflare account (nameservers `jimmy`/`serena`). Once the three records are
  live in the authoritative zone and `PUT /v3/senders/domains/assetpulse.com/authenticate`
  succeeds, the code switches the From to `support@assetpulse.com` on its own
  (cache TTL 10 minutes) — no deploy needed.

## Verified

`POST /api/admin/email` to `palito.com.usd@gmail.com` → Brevo event `delivered`
one second later (previously `error: sender ... is not valid`).
