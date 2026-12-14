# PIX direct deposit (zero-KYB Guardarian → USDT TRC-20)

Status: live 2026-12-14 (version `2026.12.14-1521`).
Two implementations of the same contract — see `ARCHITECTURE.md` for why.

| Path | Purpose |
|---|---|
| `functions/utils/tron.ts` | hex⇄Base58 Tron addresses, TronGrid verification (drop-in, Web Crypto only) |
| `functions/api/deposits/pix/create.ts` | create pending row + Guardarian URL |
| `functions/api/deposits/pix/verify-tx.ts` | the five on-chain checks |
| `functions/api/admin/deposits/pix.ts` | admin queue |
| `functions/api/admin/deposits/[id]/approve.ts` | atomic D1 batch approval |
| `functions/api/pix/config.ts`, `functions/api/deposits/pix/mine.ts` | helpers the pages call |
| `schema.sql` | D1 schema, append-only triggers, `v_user_balances` |
| `worker-patches/2026-12-14-pix.js` → `worker/app-worker.js` | the same flow on the live Postgres store |
| `pix-deposit.html`, `admin-pix.html` | pages (emerald `#10b981` on `#0b1120`) |

## Guardarian: what the docs actually allow

Source: `docs.guardarian.com/docs/checkout/widget-parameters` and
`docs.guardarian.com/docs/create-exchange`.

* The **partner widget** is `https://guardarian.com/calculator/v2` and
  **requires `partner_id` + `signature`** on every URL. There is no keyless
  widget.
* The **partner API** (`POST /v1/transaction`, which is the only way to set
  `payout_address` up front) requires `x-api-key` plus an RSA-SHA256
  `Partner-Signature`.
* The only **zero-KYB, no-account** entry point is the public retail page
  `https://guardarian.com/buy-usdt`.

So AssetPulse links to:

```
https://guardarian.com/buy-usdt
  ?default_fiat_currency=BRL
  &default_crypto_currency=USDT
  &default_crypto_network=TRON
  &default_from_amount=<BRL>
  &from_amount=<BRL>
  &fiat_currencies_list=[{"ticker":"BRL","network":"BRL"}]
  &crypto_currencies_list=[{"ticker":"USDT","network":"TRON"}]
  &redirects_successful=https://assetpulse-app.pages.dev/pix-deposit?paid=1
  &redirects_cancelled=https://assetpulse-app.pages.dev/pix-deposit?cancelled=1
```

`default_*` / `fiat_currencies_list` / `crypto_currencies_list` /
`redirects_*` are the documented widget parameter names; they are passed to the
public page on a best-effort basis. **The payout address cannot be prefilled
without a partner account**, so the page shows the admin wallet with a copy
button and tells the user to paste it. When `GUARDARIAN_WIDGET_TOKEN` is set to
`partner_id:signature`, the same builder switches to `/calculator/v2`.

## TronGrid: the real endpoints

The spec's `GET /v1/transactions/{hash}/events` was already the right path; the
malformed variants (`.../transactions/{hash}` on v1) return 404. Used here:

* `GET https://api.trongrid.io/v1/transactions/{txid}/events`
  → `data[]` with `contract_address`, `event_name`, `result.{from,to,value}` (hex), `block_number`, `block_timestamp`
* `POST https://api.trongrid.io/wallet/gettransactionbyid` `{"value": txid}`
  → `ret[0].contractRet === "SUCCESS"`

Header `TRON-PRO-API-KEY` is sent when `TRONGRID_API_KEY` is set. Without it the
public limit applies and a 429 is surfaced to the user as "TronGrid is rate
limited — retry in a minute" (never a crash).

## The five checks (`verify-tx`)

1. **Replay** — `tx_hash` not already attached to another `pix_deposits` row (checked before any TronGrid call).
2. **Confirmed** — `ret[0].contractRet === 'SUCCESS'`, event has a `block_number`, and `block_timestamp >= deposit.created_at − 5 min`.
3. **Token** — `contract_address === TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t` and `event_name === 'Transfer'`.
4. **Recipient** — `result.to` hex → Base58Check equals `ADMIN_TRON_WALLET`.
5. **Amount** — `usdt = Number(result.value) / 1e6`, taken only from the event; compared with `fiat_amount_brl / 5.5` and flagged (`amount_warning = 1`) when outside 0.5×–1.6×.

Rate limit: 10 deposits/day/user, 20 verification attempts/hour/user. The deposit
must belong to the caller.

## Approve

Postgres: one data-modifying CTE (`apPixApproveSql`) that claims the row
(`UPDATE … WHERE status='ready_to_approve'`), writes the `PIX_DEPOSIT` ledger row,
mirrors USDT into `asset_balances`, writes `WELCOME_BONUS` (first approved
deposit only), stamps `users.first_deposit_at`, and writes the 8.5%
`REFERRAL_BONUS` to `users.referred_by`. The claim is the idempotency lock: a
second POST matches zero rows and writes nothing.

D1 drop-in: the same effects as one `env.DB.batch([...])` transaction, plus
partial unique indexes (`ledger_pix_deposit_once`, `ledger_welcome_bonus_once`)
and append-only triggers.

## Diagnostics

`POST /api/pix/diag` (header `x-ap-diag: HMAC-SHA256(PRIVY_APP_SECRET,"assetpulse-pix-diag")`)
runs 18 assertions against the live store with a stubbed TronGrid and deletes
everything it creates. `POST /api/pix/diag/sql` runs the approve CTE against
fixtures and returns the raw result.

## Known gaps

* The live Postgres store has **no append-only triggers** on `ledger` (the D1
  schema does). Application code only inserts; enforce with a trigger if you
  want it guaranteed at the database level.
* Guardarian cannot prefill the payout address without a partner account (see
  above) — the user must paste `TDU1sfxkTUP7KA1wcmks8BmbEA3nrHJsZk`.
* No webhook from Guardarian: the flow relies on the customer pasting the TXID,
  which is verified on-chain. A customer who pays and never returns leaves a
  `pending` row; the admin can still find the transfer on Tronscan.
* TronGrid unauthenticated is rate limited; set `TRONGRID_API_KEY` for
  production volume.
