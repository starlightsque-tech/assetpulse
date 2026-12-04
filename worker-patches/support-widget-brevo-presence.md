# Support widget — admin presence, one button, 5-minute cycle

_Applied 2026-12-04 to the `app` Worker and the Pages site._

## Problem

Admin → Settings showed **Brevo chatbox ON** and the admin was signed in, yet
the floating **Support** worker pill kept appearing on the app and on the admin
console. `/api/public-settings` returned `support.online: false`, so
`assets/chat.js` chose `mode: "support"`.

## Fix

- `/api/public-settings` now treats the requesting signed-in admin as online:
  it stamps `support_presence` for that admin and answers `online: true`.
  Visitors still get presence from any admin heartbeat within 3 minutes.
- `support_presence` is counted only for active admins (`users.role='admin'`,
  `users.status='active'`).
- `assets/chat.js`: a signed-in operator confirms their own presence
  (`state.selfAdmin`), keeps a heartbeat every 45 s even when the tab is in the
  background, and `decide()` uses `brevoOn && (adminOnline || selfAdmin)`.
- The admin panel toggle calls `window.APSupportRefresh()` so the floating
  button changes as soon as the switch is saved.

## Behaviour now

| Brevo switch | Operator online | Shown every 5 minutes |
|---|---|---|
| ON | yes | Brevo chatbox only (bottom-right) |
| ON | no | Support worker pill |
| OFF | yes or no | Support worker pill |

Both controls sit in the same bottom-right corner and only one is ever visible.
The Brevo widget is forced to `buttonPosition: 'br'` and the CSS pins the
container to the right.

## Brevo tracker

`assets/brevo-tracker.js` loads the official Brevo SDK (`client_key
d57imzm4j9sy9r9xs9kpedjx`) and is included on every HTML page, so Brevo
Conversations can track visitors, page movement and navigation.
