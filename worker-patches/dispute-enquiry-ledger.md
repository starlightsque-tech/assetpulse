# Dispute page, account enquiry, ledger edits

_Applied 2026-12-02 to the `app` Worker (version 324)._

## Account enquiry

`POST /api/account/enquiry {message}` (signed in) builds the account summary
(status, verification, KYC, tier, capital/WAB/bonus/deposits, active plans,
last 10 ledger rows, the user's message) and sends it to the account email via
`mail()` and, when `telegram_chat_id` is set, via `sendTgMessage()`. Response:
`{ok, email, telegram, summary}`.

## Dispute

The `/dispute` page files a support ticket through the existing
`POST /api/chat/ticket` (subject `Dispute — <type> · <ref>`), so it gets the
normal Case ID, email trail and admin Case tracker entry. No new table.

## Ledger ↔ withdrawal

- `ALTER TABLE withdrawals ADD COLUMN ledger_id bigint` (done in Supabase).
- The withdraw handler stores the `withdraw_hold` ledger id on the withdrawal.
- `POST /api/admin/withdrawals/update` now accepts `amount`, `note`, `network`,
  `address` and writes them back to the linked ledger row
  (`amount`, `note`), without touching `created_at`.
- `POST /api/admin/ledger` was already date-safe; the admin prompt now also
  edits `kind`.

## Invalid dates

`dateShort()` in `assets/app.js` now parses `YYYY-MM-DD HH:MM:SS+00` correctly
(the old code appended `Z` after an existing offset → Invalid Date). Missing
`created_at` defaults were added on `ledger`, `deposits`, `withdrawals`,
`notifications`, `chat_threads`, `chat_messages`, and existing NULLs backfilled.
