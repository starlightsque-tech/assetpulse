# PIX / Guardarian direct deposit (BTC on-chain + USDT TRC-20)

Status: live 2026-12-14 (version `2026.12.14-1636`).
Two implementations of the same contract — see `ARCHITECTURE.md` for why.

| Path | Purpose |
|---|---|
| `functions/utils/tron.ts` | hex⇄Base58 Tron addresses, TronGrid verification (drop-in, Web Crypto only) |
| `functions/utils/session.ts` | session helpers + `guardarianCheckoutUrl(env, brl, asset)` |
| `functions/api/deposits/pix/create.ts` | create pending row + Guardarian URL (`asset`: `BTC` \| `USDT`) |
| `functions/api/deposits/pix/verify-tx.ts` | the on-chain checks, per asset |
| `functions/api/admin/deposits/pix.ts` | admin queue |
| `functions/api/admin/deposits/[id]/approve.ts` | atomic D1 batch approval |
| `functions/api/pix/config.ts`, `functions/api/deposits/pix/mine.ts` | helpers the pages call |
| `schema.sql` | D1 schema (`asset`, `reconciled`), append-only triggers, `v_user_balances` |
| `worker-patches/2026-12-14-pix.js` → `worker/app-worker.js` | the original flow on the live Postgres store |
| `worker-patches/2026-12-14-pix-v2.md` | BTC + reconciler + Postgres ledger-guard change set (live) |
| `pix-deposit.html`, `admin-pix.html` | pages (emerald `#10b981` on `#0b1120`) |

## Assets: exactly two crypto options

`crypto_currencies_list` is always exactly
`[{"ticker":"BTC","network":"BTC"},{"ticker":"USDT","network":"TRON"}]`.
`default_crypto_currency` / `default_crypto_network` preselect the asset the
customer picked on `/pix-deposit`. There is no third crypto asset anywhere in
the flow.

| Asset | Chain | Admin wallet | Explorer used by verify-tx |
|---|---|---|---|
| USDT | TRON TRC-20 | `ADMIN_TRON_WALLET` (`TRDoyv5KV1DgVzcy9c7DHrfH7x1binbdfs`) | TronGrid |
| BTC | Bitcoin on-chain | `ADMIN_BTC_WALLET` (`bc1qgulrm6namfdzczagdww6mfsps07379297z302f`) | blockstream.info (no key) |

Fiat rails are **not** restricted: the URL sets `default_fiat_currency=BRL` and
does **not** send `fiat_currencies_list`, so Guardarian keeps its full rail set
(bank transfer, card, PIX, ACH, SEPA, Google Pay). The page states this.

## Guardarian: what the docs actually allow

Source: `docs.guardarian.com/docs/checkout/widget-parameters` and
`docs.guardarian.com/docs/create-exchange`.

* The **partner widget** is `https://guardarian.com/calculator/v2` and
  **requires `partner_id` + `signature`** on every URL. There is no keyless
  widget.
* The **partner API** (`POST /v1/transaction`, the only way to set
  `payout_address` up front) requires `x-api-key` plus an RSA-SHA256
  `Partner-Signature`.
* The only **zero-KYB, no-account** entry points are the public retail pages
  `https://guardarian.com/buy-btc` and `https://guardarian.com/buy-usdt`.

So AssetPulse links to:

```
https://guardarian.com/buy-btc   (or /buy-usdt)
  ?default_fiat_currency=BRL
  &default_crypto_currency=BTC   (or USDT)
  &default_crypto_network=BTC    (or TRON)
  &default_from_amount=<BRL>
  &from_amount=<BRL>
  &crypto_currencies_list=[{"ticker":"BTC","network":"BTC"},{"ticker":"USDT","network":"TRON"}]
  &redirects_successful=https://assetpulse-app.pages.dev/pix-deposit?paid=1
  &redirects_cancelled=https://assetpulse-app.pages.dev/pix-deposit?cancelled=1
```

`default_*` / `crypto_currencies_list` / `redirects_*` are the documented widget
parameter names, passed to the public page on a best-effort basis. **The payout
address cannot be prefilled without a partner account**, so the page shows the
matching admin wallet with a copy button. When `GUARDARIAN_WIDGET_TOKEN` is set
to `partner_id:signature`, the same builder switches to `/calculator/v2`.

## Verification (verify-tx)

The chain is chosen by the stored `pix_deposits.asset`, never by the browser.

**USDT (TronGrid)**
1. replay — the hash is not on another deposit (checked first)
2. confirmed — `ret[0].contractRet === 'SUCCESS'` + block number, and
   `block_timestamp >= created_at − 5 min`
3. token — contract `TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t`, event `Transfer`
4. recipient — `result.to` decoded to Base58 equals `ADMIN_TRON_WALLET`
5. amount — `value / 1e6`, sanity-checked against `fiat_amount_brl / 5.5`

**BTC (blockstream.info, keyless)**
1. replay — same check
2. `GET /tx/<txid>/status` → `confirmed: true` with a block height
3. `GET /tx/<txid>` → sum `vout[].value` (sats) for outputs whose
   `scriptpubkey_address` equals `ADMIN_BTC_WALLET`; zero such outputs is a
   recipient failure
4. `block_time >= created_at − 5 min`
5. amount = `sats / 1e8` BTC; the expected BTC is `(brl / 5.5) / price_BTC`
   when a BTC price is known (`settings.price_BTC`), else no warning is raised.
   Outside 0.5×–1.6× sets `amount_warning = 1` (review, not rejection).

Rate limit: 10 deposits/day/user, 20 verification attempts/hour/user. The
deposit must belong to the caller.

## Pending-PIX reconciler

A `*/10 * * * *` cron task on Worker `app` (and `POST /api/admin/pix/reconcile`
for on-demand runs) scans the admin TRON wallet:

```
GET https://api.trongrid.io/v1/accounts/TRDoy…/transactions/trc20
    ?limit=100&only_confirmed=true&only_to=true
    &contract_address=TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t
    &min_timestamp=<watermark>
```

For each incoming transfer it looks for a `pending` USDT deposit where
`|usdt − fiat_amount_brl/5.5| <= max(0.50, 3 %)`, the transfer is not older than
the deposit, and the hash is unused; then it claims that row:

```sql
UPDATE pix_deposits
   SET status='ready_to_approve', payout_hash=?, usdt_received=?,
       verified_at=datetime('now'), verify_note='reconciled from TRON transfer (…)',
       reconciled=1
 WHERE id=? AND status='pending' AND (payout_hash IS NULL OR payout_hash='')
```

The `WHERE` clause plus `UNIQUE(payout_hash)` make double-claiming impossible.
The watermark (`settings.pix_reconciler_ts`, ms) only moves forward;
`settings.pix_reconciler_last` records the last run. `{dry_run:true}` returns the
same matches without writing. Matched rows show a **reconciled** badge and the
asset in `/admin/pix`.

## Approve

Postgres: one data-modifying CTE (`apPixApproveSql`) that claims the row
(`UPDATE … WHERE status='ready_to_approve'`), writes the `PIX_DEPOSIT` ledger row,
mirrors USDT into `asset_balances`, writes `WELCOME_BONUS` (first approved
deposit only), stamps `users.first_deposit_at`, and writes the 8.5%
`REFERRAL_BONUS` to `users.referred_by`. The claim is the idempotency lock: a
second POST matches zero rows and writes nothing. A BTC deposit is credited in
its BTC amount (`usdt_received` holds the asset amount; `asset` says which).

D1 drop-in: the same effects as one `env.DB.batch([...])` transaction, plus
partial unique indexes (`ledger_pix_deposit_once`, `ledger_welcome_bonus_once`)
and append-only triggers.

## Append-only ledger (both stores)

* D1: `ledger_no_update` / `ledger_no_delete` triggers in `schema.sql`.
* Postgres (live): `ledger_append_only()` + `ledger_no_update_delete`
  (`BEFORE UPDATE OR DELETE … FOR EACH ROW`), created idempotently by the
  Worker's `ensureLedgerGuard()` (called from the PIX ensure-schema path) and
  applied on demand by `POST /api/admin/pix/ledger-guard`, which also runs a
  rolled-back self-test (INSERT ok, UPDATE blocked, DELETE blocked, no residue).

## Diagnostics

`POST /api/pix/diag` (header `x-ap-diag: HMAC-SHA256(PRIVY_APP_SECRET,"assetpulse-pix-diag")`)
runs assertions against the live store with a stubbed TronGrid and deletes what
it creates. `POST /api/pix/diag/sql` runs the approve CTE against fixtures.

## Known gaps

* Guardarian cannot prefill a payout address without a partner account (see
  above) — the customer pastes the wallet shown on the page.
* No webhook from Guardarian: a customer who pays and never returns still gets
  reconciled by the cron if the amount matches a pending deposit; otherwise the
  admin sees the transfer on Tronscan.
* TronGrid unauthenticated is rate limited; `TRONGRID_API_KEY` is set on the
  Worker as a secret for production volume.
* Bitcoin verification depends on the public blockstream.info API (no key); a
  429 is surfaced to the user as "explorer is busy, retry".
