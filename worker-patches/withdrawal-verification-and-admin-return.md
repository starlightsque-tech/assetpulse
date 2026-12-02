# Withdrawal limit verification + return-to-admin

_Applied 2026-12-02 to the `app` Worker (version 331)._

## No more tier refusal / "undefined account" notice

`/api/withdraw` no longer calls `checkLimit()`. When the amount is above the
tier's single/daily withdrawal limit it:

1. creates a `withdrawal_verifications` row (amount, network, address, tier,
   limit, fee, pay address),
2. sets `users.withdraw_frozen = 1`,
3. returns `{ok:true, frozen:true, verification}` — the request is **not**
   rejected and no `withdraw_hold` ledger row is written.

Fee = max($5, 2% of the requested amount). Pay address = the USDT address from
the payment configuration.

## User flow

- `GET /api/withdraw/verification` → `{frozen, verification}`.
- `/withdraw` renders a "Withdrawal access frozen" card with the reason, the
  tier limit, the fee, the TRC20 address + Copy, an upload control and a
  "Request verification in chat" link.
- `POST /api/withdraw/verification/slip {id, slip}` stores the image and sets
  status `paid`.
- Any later `/api/withdraw` call while frozen returns `frozen:true` instead of
  a 403, so the card is always shown.

## Admin flow

- `GET /api/admin/withdrawal-verifications`
- `POST /api/admin/withdrawal-verifications/review {id, action: approve|reject}`
  - approve → status `approved`, `withdraw_frozen = 0`, notification + email.
  - reject → status `rejected`, withdrawals stay frozen.

Admin → Withdrawals shows a "Withdrawal limit verifications" card above the
table with the slip viewer and Confirm payment & unfreeze.

## Return to admin panel

- `login-as` now also mints a fresh admin session and returns it as
  `adminToken`; the browser stores it in `localStorage`.
- Every investor page shows a fixed "← Return to admin panel" button while that
  token exists.
- `POST /api/admin/return {token}` is registered **before** the admin guard (the
  active session is the investor's), validates the token belongs to an admin and
  sets it back as `ap_session`.
