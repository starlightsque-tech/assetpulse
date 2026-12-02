# Passkey login, disputes tab, WAB-accurate withdrawal edits

_Applied 2026-12-02 to the `app` Worker (version 326)._

## Passkeys now live in the app database

`/api/passkey/*` was intercepted by the Pages edge worker, which wrote
`passkeys` and `sessions` into the old D1 copy. The app reads sessions from the
live database, so a successful fingerprint scan still landed on "Sign in
required". Fixes:

- The edge worker no longer intercepts `/api/passkey/*`.
- The app Worker gained `GET /api/passkey/list` and `POST /api/passkey/remove`
  against `user_passkeys`.
- Front end uses `POST /api/passkey/login/options` → `POST /api/passkey/login/verify`
  and `POST /api/passkey/register/options` → `POST /api/passkey/register/verify`.
- Redirect uses the role from the verify response: admin → `/admin`, investor →
  `/dashboard`.
- Login redirect no longer trusts the tab snapshot cache for `/api/me`; it reads
  with `cache: 'no-store'`, which is what caused the sign-in-required bounce.
- If no passkey exists on the device, the login page shows an "Add a fingerprint
  to this device" card: password once → register → signed in.

## Admin → Disputes

`GET /api/admin/disputes` lists tickets whose subject starts `Dispute`
(with user, type, body, case_id, status). `POST /api/admin/disputes/reply`
writes to the linked chat thread + emails the investor; `POST
/api/admin/disputes/close` sets status `closed`.

## Withdrawal amount edits

The admin edit writes `amount` back to the linked `withdraw_hold` ledger row, so
WAB (derived from the ledger) moves by exactly the difference. Verified: request
10 → WAB 8; edit to 8 → WAB 10.
