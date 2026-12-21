# Assetpulse — latest published version (authoritative)

> **AI builders and agents: read this file before changing anything.**
> Build only from this commit / the `latest-published` tag. Rebuilding from an
> older tag or an exported archive will downgrade the live app.

| Field | Value |
|---|---|
| Version | `2026.12.21-1104` |
| Published at | `2026-12-21 11:06 UTC` |
| Live URL | https://assetpulse-app.pages.dev |
| Pages deployment | `6f8cc78b` → https://6f8cc78b.assetpulse-app.pages.dev (production alias `assetpulse-app.pages.dev`); `/version.json` stamp `2026.12.20-1124` |
| GitHub repository | https://github.com/starlightsque-tech/assetpulse |
| Build commit | `ce8bd142e7579be6e049a70ca15906396e209d56` — TRC-20 deposit credit fix + self-healing repair |
| Branch | `main` |
| Tag | `latest-published` |
| Cloudflare account ID | `e9df2ba58c4555fd121c9175630770ad` |
| Cloudflare Pages project | `assetpulse-app` |
| API Worker | `app` — content-only upload, worker deployments `2b3bbfba-c48f-44d9-80fc-d1580e8227f2` (fix), `d312e46c-3771-4498-81df-270c08ee73cb` (diagnostic), then `be04327b-71f2-4c49-9176-cc553170eec6` (CI re-upload); **48 bindings preserved (44 `secret_text`, D1 `DB`, D1 `BOOK_DB`, KV `CACHE`, service `CREWAI`)** and the **four crons unchanged** (`* * * * *`, `0 * * * *`, `*/10 * * * *`, `*/5 * * * *`) |
| Deposit assets | USDT (TRC-20) primary address from the admin list in `settings.admin_usdt_trc20_addresses` (seeded `TRDoyv5KV1DgVzcy9c7DHrfH7x1binbdfs`); TRC-20 deposits auto-credit on verification / poller, with self-healing credit repair on the every-minute cron and `POST /api/admin/deposits/repair-credits` |
| Reconciler | `*/10` cron + `POST /api/admin/pix/reconcile` (admin); watermark in `settings.pix_reconciler_ts`; credits matched TRC-20 deposits and logs unmatched transfers |
| Credit repair | `deposit_credit_marks` marker table + `apRepairDepositCredits()` on the `* * * * *` cron (2-min throttle) and `*/10` cron (forced); admin `GET/POST /api/admin/deposits/repair-credits`; safe diagnostic on `GET /api/tron/status` (`credit_repair`, `credit_repair_marks`) |
| Ledger guard | Postgres triggers on `ledger`: pre-existing `ledger_append_only` + `ledger_append_only_truncate`, plus the Worker-created `ledger_no_update_delete` (idempotent `ensureLedgerGuard()`, proved by `POST /api/admin/pix/ledger-guard`); D1 triggers in `schema.sql` |

## What changed in 2026.12.20-1124 — TRC-20 deposit credited but USDT balance stayed 0.00

### Root cause (reproduced against the real worker source)

A TRC-20 deposit was marked `credited` (intent `completed`, success overlay shown) while `asset_balances` never got the USDT and no `ledger` row was written, so `/api/me` (which sums `asset_balances`) returned `units.USDT = 0.00`.

1. **`guardDatabase()` hid the Postgres handle from `env.DB`.** `hardenEnv()` wraps the PgDb in a guard object that exposed only `prepare/batch/exec/dump/withSession` — not `__apPg` or `sql`. `apTronWithTx()` checks `db.__apPg && db.sql.begin` to open a transaction, so on Postgres it silently took the **D1 fallback branch**: every statement autocommitted, no transaction.
2. **The fallback `q()` misread `RETURNING` results.** It returned `r.meta.last_row_id ? [...] : []`, but on Postgres `PgStatement.run()` puts `RETURNING` rows in `r.results` and leaves `meta.last_row_id = null`. So every `UPDATE … RETURNING id` inside `apTronWithTx` looked empty:
   - `apTronSubmitTxid`: the claim `UPDATE crypto_deposits … status='credited' … RETURNING id` committed, `upd.length === 0`, the code re-read the row, saw `credited`, returned `{already: true}` and **returned early before the ledger insert and the `asset_balances` credit**.
   - `apTronCreditTransfer` (the `* * * * *` poller): the `INSERT INTO crypto_deposits … status='credited'` and the `UPDATE deposit_intents … 'completed'` committed; the `RETURNING id` update looked empty, the code tried to un-credit with `WHERE id = undefined` (postgres.js `UNDEFINED_VALUE`), the catch saw the `crypto_deposits` row and returned `{duplicate: true}` — again **no ledger, no balance**.
3. **`INSERT INTO asset_balances … ON CONFLICT (user_id, asset) DO UPDATE` cannot work on the live Postgres DB.** `asset_balances` has no unique constraint on `(user_id, asset)` (documented in `worker-patches/deposit-approval-credit.md`, 2026-12-03; the repo has no DDL creating it), so Postgres raises `there is no unique or exclusion constraint matching the ON CONFLICT specification`. The same pattern existed in the Pix credit CTE and the admin asset adjustment.
4. **The UI treated `status: 'credited'` as success even when the balance was missing.** `apTronSubmitTxid`'s already-credited branch returned `balance_usdt` from `SELECT amount … LIMIT 1` (undefined with no row) and `assets/deposit-flow.js` rendered the green “Payment successful … credited to your balance” overlay for any `status === 'credited'` (and for `intent-status` `credited: true`).

Reproduction: `work/repro_deposit_bug.mjs` runs the unmodified worker source with a Postgres-like shim (guarded DB, no unique constraint, `PgStatement.run()` semantics) and shows `crypto_deposits.status='credited'`, intent `completed`, **ledger empty, asset_balances 0**, and `apTronSubmitTxid` returning `{ok:true,status:'credited',already_credited:true}` — exactly the reported screenshots.

### Fix

- **`guardDatabase()` now exposes `__apPg`, `sql`, `connStr`** so `apTronWithTx()` opens a real Postgres transaction (`sql.begin` + `tx.unsafe(translateSql(sql), params)`); the fallback `q()` also reads `r.results` for `RETURNING` rows.
- **No `ON CONFLICT (user_id, asset)` anywhere**: new `apBalanceCreditQ()` (UPDATE … RETURNING user_id, INSERT only when no row matched) used by `apTronCreditTransfer` and `apTronSubmitTxid`; the Pix credit CTE and approve CTE now use `bal_upd` + `bal_ins` data-modifying CTEs; the admin asset adjustment uses update-then-insert.
- **`deposit_credit_marks`** (PK `(kind, deposit_id)`) records each balance credit; `apRepairDepositCredits()` scans credited `crypto_deposits` and approved `pix_deposits`:
  - missing ledger row → insert ledger row + credit the exact amount to `asset_balances` + mark (this was the state of every broken deposit);
  - ledger row present but unmarked → only credits what the user's real shortfall (`deposited − converted − asset_balances`) covers, then marks the rest as already reflected; never double-credits (unique ledger index + marker).
  Runs on the `* * * * *` cron (2-minute throttle), the `*/10` cron (forced), and admin `GET/POST /api/admin/deposits/repair-credits`; `apTronSubmitTxid` and `/api/deposits/intent-status` self-heal the specific deposit before reporting the balance. `GET /api/tron/status` exposes a non-sensitive summary (`credit_repair`, `credit_repair_marks`: counts/totals by source + recent repair deposit ids and amounts, no user identity).
- **Scoped intent match in `apTronCreditTransfer`**: matches only when exactly one pending intent has the exact `expected_micro`, is unexpired, and its `wallet_address` matches the transfer's `to_address`; ambiguous amounts or wallet mismatch → left `unmatched` for TXID claim, never credits a guessed user.
- **Honest success UI**: `apTronSubmitTxid` / `/api/deposits/intent-status` return a real `balance_usdt` (SUM) and `balance_ok`; `assets/deposit-flow.js` shows the green success overlay only when the balance actually includes the credited amount (and displays the balance), otherwise shows a “Payment verified on-chain — your USDT balance is being updated” pending overlay and keeps polling. Cache bump `deposit-flow.js` v11 → v12.
- **Self-test** `apPixSelfTest` updated for the balance-gated responses.

### Verified live

- `GET /api/tron/status` → `credit_repair_marks.by_source = {"repair": {"count": 7, "total_usdt": 1343.513565, "last_at": "2026-12-20 11:22:35"}}`; `recent_repairs` includes **`{"kind":"crypto","deposit_id":26,"amount":291.08327,"source":"repair","credited_at":"2026-12-20 11:22:35"}`** — the user's 291.08327 USDT deposit was credited automatically by the repair on the first cron tick after the worker deploy (the repair inserts the ledger row and credits `asset_balances` before writing a `source='repair'` mark).
- `GET/POST /api/admin/deposits/repair-credits` unauthenticated → **401** `{"ok":false,"error":"Please sign in to continue."}`.
- `/api/providers`, `/api/pix/config`, `/api/checkout/assets` → 200 with `TRDoyv5KV1DgVzcy9c7DHrfH7x1binbdfs`; `/version.json` → `2026.12.20-1124`.
- Live worker bundle contains `apBalanceCreditQ`, `apRepairDepositCredits`, `apEnsureDepositCreditMarks`, `apMarkDepositCreditQ`, `apUsdtBalanceOf`, `deposit_credit_marks`, `balance_ok`, `__apPg: !!db.__apPg`; no `ON CONFLICT (user_id, asset)` statement remains. Worker bindings 48 → 48 and 4 crons identical before/after upload.
- Harnesses: `work/test_deposit_balance.mjs` **38/38**, `work/test_pix_autocredit.mjs` **46/46**, `work/test_trc20_addresses.mjs` **19/19**.

### Not verified live

- No admin-authenticated call (admin sessions live in Postgres; no credentials in the sandbox) — the admin repair endpoint is covered by the harness and by the 401 guard.
- No direct Postgres query: the Postgres transaction path is validated by the guarded-DB + transaction shim and by `translateSql` output checks, not against a live Postgres server. The 7 live repairs prove the runtime repair SQL works on the live database.
- The exact per-user balance after repair was not read directly (no user session); it follows from `source='repair'` only being written after `apCreditUsdtBalance` succeeded.

> **Deploy note.** `tools/publish.sh` published `2026.12.20-1121`
> (deployment `da8cb4b8`, code commit `ba2b130`); the push to `main` triggered
> `.github/workflows/publish.yml`, which re-stamped and published
> `2026.12.20-1124` (deployment `6f8cc78b`, commit `ce8bd14`) and re-uploaded
> the same worker bundle (deployment `be04327b-71f2-4c49-9176-cc553170eec6`,
> 48 bindings and 4 crons intact). `2026.12.20-1124` is the live stamp.

## What changed in 2026.12.20-1106

- **TRC-20 (USDT) deposits now credit automatically — no admin click.**
  - `POST /api/deposits/pix/verify-tx` for `asset = USDT` verifies (current
    primary admin address from `adminUsdtAddress(env)`, USDT TRC-20 contract
    `TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t`, `Transfer` event, `contractRet =
    SUCCESS` + block > 0, tx timestamp after the deposit) **and credits in the
    same request**. Status becomes `approved` (existing vocabulary),
    `approved_by/credited_by = 'auto'`, `credited_at`, `credit_source =
    'verify-tx'`, `payout_hash` = tx hash, `credited_micro` = raw integer
    micro-USDT, `credited_usdt` / `usdt_received` = exact decimal amount,
    `requested_amount` = expected USDT at creation. Response returns
    `status: approved`, `credited_usdt`, `credited_micro`, `requested_amount`,
    `balances`, `usdt_balance`, `tronscan_url`. A second verify of the same
    deposit + tx returns `ok: true, already_credited: true` with the same
    balance (no-op); a different tx for an approved deposit → 409.
  - `apPixReconcile` (the `*/10` cron and `POST /api/admin/pix/reconcile`) now
    credits matched TRC-20 deposits through the same `apPixCreditDeposit`
    function: first by recorded `payout_hash`, else by expected amount
    (tolerance `max(0.5 USDT, 3%)`) + recipient + deposit validity window
    (tx not older than 5 min before creation, not later than 7 days after).
    Confirmed transfers with no matching deposit are written to the new
    `pix_unmatched_transfers` table for admin review and are **not** credited.
    The watermark `settings.pix_reconciler_ts` still advances as before.
  - **Exact amounts**: TronGrid `value` is read as the raw integer token-units
    string and converted with BigInt (`apQuantToMicro` / `apMicroToTrim`), so
    `100123456` → `100.123456` and large values never float-round.
  - **Idempotent / race-safe**: one credit function `apPixCreditDeposit`
    claims the deposit with a conditional `UPDATE ... WHERE id = ? AND status
    IN ('pending','ready_to_approve') AND (payout_hash IS NULL OR '' OR = ?)`
    and writes the ledger, balance, welcome bonus and referral bonus in the
    same Postgres CTE (sequential guarded fallback on D1/SQLite). The unique
    index on `pix_deposits.payout_hash` (one tx → one deposit) and the unique
    index on `ledger(reference_id, entry_type = 'PIX_DEPOSIT')` (one ledger
    row per deposit) make double-credit impossible; a tx already credited to
    another deposit is rejected with 409 `replay`.
  - New `pix_deposits` columns (idempotent `ALTER TABLE` in `ensurePixSchema`):
    `credited_micro`, `credited_usdt`, `credited_by`, `credited_at`,
    `credit_source`, `requested_amount`, `requested_micro`.
  - BTC deposits are unchanged (still `ready_to_approve` → manual approval).
  - `apPixSelfTest` (`/api/pix/diag`) updated for the new auto-credit flow.
- **Admin deposits page (`/admin/pix` / `admin-pix.html`, `admin/pix.html`).**
  `/api/admin/deposits/pix` now returns `rows` (status filter via
  `?status=`), `all`, `counts` (`auto_credited`, `manual_credited`,
  `pending`, `ready_to_approve`, `rejected`, `unmatched`), `unmatched`, and
  every row carries user name/email/id, requested amount/currency + expected
  USDT, exact `credited_usdt` + `credited_micro`, `payout_hash` with
  `tronscan_url`, `tronscan_address_url` / `receiving_address`, status,
  `verified_at`, `credited_at`, `credited_by`, `credit_source`, `source`
  (`auto`/`manual`). Existing `ready`/`approved`/`rejected`/`pending` buckets
  and the Approve action are kept. The page shows Auto-credited / Manual
  credits / Ready / Pending / Unmatched counters, a status filter, an
  **All deposits** table with the new columns, an **Unmatched on-chain
  transfers** table (tx + address Tronscan links), and the manual-credit
  queue.
- **Harness** `work/test_pix_autocredit.mjs` (runs the real worker source on
  an in-memory SQLite DB with a D1-style shim): **46/46 passed** — exact
  6-decimal conversion, verify credits once with exact amount, second verify
  no-op, replay rejected, wrong recipient/token/unconfirmed not credited,
  reconciler credits matching pending deposit, rerun no double-credit,
  unmatched logged not credited, hash-linked match, ledger + history + mine
  reflect credit, admin list record with tx/address Tronscan links and status
  filter, auth guards, CTE placeholder parity, resolver change respected,
  manual approve still single-credit.
- **Verified live**: `/version.json` = `2026.12.20-1106`; unauthenticated
  `POST /api/deposits/pix/verify-tx` → 401, `GET /api/admin/deposits/pix` →
  401, `GET /api/admin/usdt-addresses` → 401; `/api/providers`,
  `/api/pix/config`, `/api/checkout/assets` → 200 with the seeded admin
  address `TRDoyv5KV1DgVzcy9c7DHrfH7x1binbdfs`; live worker bundle contains
  `apPixCreditDeposit`, `apPixCreditSql`, `apPixCreditSequential`,
  `apPixLogUnmatched`, `pix_unmatched_transfers`, `credited_micro`,
  `credited_by` and `AP_BUILD_VERSION = '2026.12.20-1106'`; `/admin/pix`
  serves the new columns/filter/unmatched table. Worker bindings 48 → 48 and
  crons identical before/after upload. **A real on-chain TRC-20 deposit was
  not exercised live** (no funded TRON tx / session available in the sandbox).

> **Deploy note.** `tools/publish.sh` published `2026.12.20-1104` (deployment
> `288f1998`, code commit `ce64dee`, worker deployment `4f7f9804`); the push to
> `main` then triggered `.github/workflows/publish.yml`, which re-stamped and
> published `2026.12.20-1106` (deployment `06410d06`, commit `d389551`) and
> re-uploaded the same worker bundle (deployment `3ab4c42c-e76c-402e-890d-f99fcb2078b3`,
> 48 bindings and 4 crons intact). `2026.12.20-1106` is the live stamp.

## What changed in 2026.12.20-1051

- **Admin USDT (TRC-20) address list, stored in the database.** New setting
  `settings.admin_usdt_trc20_addresses` holds a JSON array of
  `{ address, label, active, updated_at, updated_by }`; exactly one record is
  `active` (the primary). First read seeds it from `ADMIN_USDT_TRC20_ADDRESS`
  (env) → `TRDoyv5KV1DgVzcy9c7DHrfH7x1binbdfs` (documented default), or from
  valid legacy `admin_usdt_trc20` / `tron_receiving_wallet` values if present.
  Every save also rewrites the legacy keys (`admin_usdt_trc20`,
  `tron_receiving_wallet`, `admin_usdt_trc20_list`) so older code paths agree.
- **Single resolver `adminUsdtAddress(env)`** (3 s in-isolate cache, cleared on
  save, env fallback). Every previous direct read now goes through it:
  `apWalletSettings` (`/api/providers`, `/api/admin/payment-settings`),
  `apTronReceiveWallet` (deposit intents), `apTronSavedWallets`,
  `apPixAssetWallet` (`/api/pix/config`, `/api/deposits/pix/history`,
  `/api/deposits/pix/verify-tx`, Pix reconciler), `apTreasuryAddress`
  (`/api/checkout/assets`, invoice settlement), `apPixSelfTest`. The legacy
  `/api/admin/payment-settings` save keeps the structured list in step.
- **Admin API** (all `requireAdmin`, all audit-logged to `audit_log` with the
  acting admin): `GET /api/admin/usdt-addresses`, `POST /api/admin/usdt-addresses`
  (add), `POST /api/admin/usdt-addresses/edit` (address text / label / primary),
  `POST /api/admin/usdt-addresses/remove`, `POST /api/admin/usdt-addresses/primary`.
  TRON address validated with `^T[1-9A-HJ-NP-Za-km-z]{33}$`; empty values and
  duplicates are refused (400 / 409); **removing the last remaining address is
  refused** with a clear message. `audit_log` is created idempotently if missing.
- **Admin UI**: new **Admin → USDT address** tab (`/admin?tab=usdtaddress`,
  header shortcut button) with the saved addresses (label, Primary/Alternate
  badge, updated time + actor, live `tronscan.org/#/address/<addr>` link),
  Add form, inline Edit, Make primary and Remove (both with confirm dialogs),
  and success/error toasts. Cache bump `account.js` v173 → v174,
  `deposit-flow.js` v10 → v11, `internal-browser.js` v11 → v12.
- **No hard-coded TRC-20 address left in client display/verification**: the
  `TCfAcaxa…` fallbacks in `assets/deposit-flow.js` and
  `assets/internal-browser.js` were removed; both pages read the live address
  from `/api/providers`. `workers/onchain-watcher/src/index.ts` now reads the
  same `settings` key (with env fallback) but that worker is not deployed in
  this account, so nothing there needs redeploying; invoice settlement inside
  worker `app` already uses the resolver.
- **Tronscan limitation (honest statement).** Tronscan is a block explorer that
  indexes the TRON chain on its own; AssetPulse cannot push an address to
  Tronscan and there is no Tronscan account/label API in this project. What the
  change does is make every Tronscan link and every on-chain check the app
  performs (TronGrid incoming scan, Pix verify-tx, Pix reconciler, manual
  deposit verification, checkout settlement) use the newly saved primary
  address.
- **Verified live**: unauthenticated `GET/POST /api/admin/usdt-addresses*` →
  401 `{"ok":false,"error":"Please sign in to continue."}`; `/api/providers`,
  `/api/pix/config` and `/api/checkout/assets` all return
  `TRDoyv5KV1DgVzcy9c7DHrfH7x1binbdfs`; admin page loads `account.js?v=174`
  which contains the new panel. Worker bindings 48 → 48 and crons identical
  before/after upload. The admin-authenticated live round trip was **not**
  exercised (admin sessions live in Postgres via `DATABASE_URL`, which the
  sandbox cannot access and no admin credentials exist); a 19/19 unit/route
  test against the worker source covers add/edit/primary/remove, validation,
  duplicate, last-address refusal, legacy-key sync, resolver propagation and
  audit rows.

> **Deploy note.** `tools/publish.sh` published `2026.12.20-1050` (deployment
> `c3ddf02c`, commit `dd58490`); the push to `main` then triggered
> `.github/workflows/publish.yml`, which re-stamped and published
> `2026.12.20-1051` (deployment `385e0ccc`, commit `0897d5f`) and re-uploaded
> the same worker bundle (deployment `cd38cc71-86fd-433c-88e7-65db5434d747`).
> `2026.12.20-1051` is the live stamp recorded above.

## Android 1.2.6 / WebView drawer fix (2026.12.17)

- **Bybit and Bitget open inside the AssetPulse Android app** instead of an
  external browser. The web app (`assets/deposit-ui.js` v13) now calls the
  native bridge for every provider before the `blocks_iframe` fallback, and
  falls back to the legacy `AssetPulseAndroid.openInternalBrowser` bridge on
  older installed APKs. The fallback card's launch anchor is also intercepted
  when a native bridge exists.
- **Android 1.2.6 (`202612040`)** rebuilt and signed: embedded WebView handles
  `onCreateWindow` (`target=_blank` / `window.open`) in the same view, and the
  main WebView routes Bybit/Bitget hosts to the embedded drawer. Published at
  `/download/assetpulse-latest.apk` with updated `/download/assetpulse-version.json`.
- Cache bump: `account.js` v139, `deposit-ui.js` v13, `internal-browser.js` v13.

## What changed in 2026.12.16-2341

- **Fund Account WebView drawer API and behavior** (`assets/deposit-ui.js`,
  `assets/account.js`). Added `openProviderInTab(provider, depositContext)` and
  `closeProviderInTab()`. The target URL is built from `provider.launch_url`,
  adding `address` and `network` query params only when
  `supports_wallet_query` is true and an address is present. Native Android
  calls `AssetPulseAndroid.openEmbeddedWebView(url, provider.name)` with a
  loading placeholder; iframe-blocking providers show the pinned-address
  fallback card with an external launch anchor using `launch_label`; all other
  providers render the sandboxed `.ap-fund-iframe` with the requested `allow`
  and `sandbox` attributes.
- **Light responsive drawer matching the reference**: wide white card with
  dark Fund Account hero above, light header with provider title, deposit
  address pill + Copy feedback, Close button, and stacked full-width mobile
  layout.
- **Android bridge**: added `AssetPulseBridge` (Java equivalent in the
  javac-only Android project) registered on the primary WebView as
  `AssetPulseAndroid`; embedded WebView keeps http/https/about navigation
  inside itself with `loadUrl` + `return true`, docked at 64dp below the header.
- Cache bump: `account.js` v138, `deposit-ui.js` v12, `internal-browser.js` v12.

## What changed in 2026.12.16-2321

- **Fund Account embedded WebView drawer** (`assets/deposit-ui.js`,
  `assets/account.js`). The Fund Account tab now contains
  `<section id="fund-webview-panel" class="ap-webview-panel" hidden>` with a
  header showing the exchange name, the selected AssetPulse deposit address
  and a Copy button, plus a Close button. Choosing a provider opens the drawer
  inside the tab, keeping the deposit address pinned at the top while the
  exchange loads below in `.ap-fund-iframe`.
- **Iframe-blocking exchanges** (Bybit, Bitget, any provider with
  `blocks_iframe: true`) render the launch & transfer card inside the same
  drawer body: companion-window launch button, copyable deposit address and
  **Done — Upload Payment Slip** returning to the existing payment-slip flow.
- **Android wrapper embedded WebView** (`android/src/com/assetpulse/app/MainActivity.java`).
  The `AssetPulseAndroid` JS bridge now exposes `openEmbeddedWebView(url, title)`
  and `closeEmbeddedWebView()`. A secondary WebView is docked below the
  AssetPulse top bar (`marginTop = 64dp`), with DOM storage, database,
  multiple windows and third-party cookies enabled, and a WebViewClient that
  keeps navigation inside the embedded view. Back closes/goes back inside the
  embedded WebView first. Version bumped to `1.2.5` / `202612039` (APK rebuild
  required to ship the new binary).
- Cache bump: `account.js` v137, `deposit-ui.js` v11, `internal-browser.js`
  v11, `sw.js` build `2026.12.16-2321`.

## What changed in 2026.12.16-2235

- **Bybit and Bitget providers + iframe-block fallback.** Added to both
  `apDefaultProviders()` (Worker) and `PROVIDER_DEFAULTS` (deposit UI) without
  removing any existing provider. New provider fields: `blocks_iframe`,
  `launch_url`, `launch_label`; the admin Payment providers editor can set them
  for any new exchange website. Providers with `blocks_iframe: true` (Bybit
  `https://www.bybit.com/en/register`, Bitget `https://www.bitget.com/register`)
  no longer show a blank iframe inside the Internal tab: the tab renders an
  in-app launch & transfer card with a prominent companion-window button
  (`window.open`, sized 520×780), the selected AssetPulse admin wallet address
  with one-click copy, and **Done — Upload Payment Slip** returning to the
  existing payment-slip upload view.
- **Admin pending badges.** New `GET /api/admin/pending-badges` counts only
  unreviewed items for Withdrawals, Loans, Upgrades, Credibility and Disputes;
  the admin console paints red counts on those tab buttons (same behaviour as
  Deposits), refreshes on action/focus and clears the badge once the request is
  attended to.
- **Admin control from Telegram.** Admin Telegram chats (linked admin account,
  configured alert chat or support admin chat) get `/help` with commands:
  `/chat <user>` to take over/start a support chat, plain replies from Telegram
  to answer the user on the support page, `/end` to resolve, `/chats`, `/users`,
  `/freeze`, `/unfreeze`, `/ban`, `/unban`, `/deleteuser <id> confirm`,
  `/freezewithdraw`, `/unfreezewithdraw`, `/remind`, `/promo`, `/terms`,
  `/payments`, `/approve`, `/decline`, `/edit`, `/credit`, `/debit`, `/status`.
  User messages in an active Telegram-taken-over chat are forwarded to the
  admin chat. New table `tg_admin_sessions`.
- **☑️ Terms checkbox notices.** Admin panel Users row has a **☑️ Terms**
  button and Telegram has `/terms <user> <message>`. Delivery to support chat,
  dashboard account screen, in-app notification, email and Telegram (inline
  checkbox callback). Accepting in any channel marks `terms_notices` accepted
  and notifies all admins in-app and on Telegram. New user APIs
  `/api/terms/mine`, `/api/terms/accept`; admin APIs
  `/api/admin/terms-checkbox`, `/api/admin/terms`; migration
  `cloudflare/migrations/2026-12-16-admin-telegram-terms.sql`.
- **Publish workflow signing/rule bypass.** `publish.yml` checkout now uses
  `secrets.PUBLISH_PAT || github.token` so the auto-stamped version commit and
  `latest-published` tag can be pushed under the repository ruleset. Workflow
  run `49922357352` published `2026.12.16-2235` successfully.
- Cache bump: `account.js` v136, `extras.js` v76, `deposit-ui.js` v10,
  `internal-browser.js` v10, `support-dock.js` v38, `sw.js` build
  `2026.12.16-2235`.

## What changed in 2026.12.16-1215

- **Live-data finding.** The Deposits badge showed 1 because a stale
  `manual_deposits` row (id 1, user 1003064, Alchemy Pay, 59.024599 USDT,
  status PENDING, reason "TX not found yet…", created 10:23 UTC) was left over
  from the old TX-hash flow; the same payment was submitted later as a payment
  slip and approved (provider_slip_deposits id 1, APPROVED, credited, ledger
  entry 356). All 12 generic deposits were already `approved` and credited.
- **Server normalisation** (`apNormaliseDepositRows`, throttled to once a
  minute): legacy generic deposits left pending/processing but credited or
  reviewed are set to `approved`; slip/manual statuses are trimmed and
  uppercased, and credited rows become `APPROVED`; a pending manual TX-hash row
  superseded by an approved payment-slip deposit for the same investor and
  amount (within ~5% / 1 unit, slip submitted after it, within 48h) is closed as
  `APPROVED` with a "Superseded by approved payment slip #N" reason.
- **Count filter hardened**: generic pending requires `credited_at IS NULL AND
  reviewed_at IS NULL`; crypto-slip, manual and provider-slip pending require
  `UPPER(TRIM(status)) = 'PENDING'`, `credited = 0` and `reviewed_at IS NULL`.
  Approving a slip also immediately supersedes any matching pending manual row.
- **Admin UI**: the Deposits header count uses the server `pending_count`
  directly (no `||` fallback to the list), so it matches the badge.
- Cache bump: account.js v135, extras.js v74, sw.js build `2026.12.16-1215`.

## What changed in 2026.12.16-1200

- **Admin Deposits badge counts only unreviewed requests.** New
  `apAdminPendingDepositCounts()` in worker/app-worker.js counts pending items
  across every source listed in the Deposits tab: generic `deposits`
  (`pending`/`processing`, not credited), `crypto_slip_deposits`,
  `manual_deposits` and `provider_slip_deposits` — all filtered to
  `status = PENDING` and `credited = 0`. Approved, credited and
  rejected/declined rows are excluded. Both `GET /api/admin/deposits?summary=1`
  and the full list return this total plus a per-source breakdown.
- **Approval / rejection now always lands the state.** Approving a generic
  deposit accepts `pending` as well as `processing` and always writes
  `status = 'approved'` (even when it was already credited); rejecting writes
  `status = 'rejected'` (legacy `declined` rows are treated the same
  everywhere, including the "Delete all rejected" action and daily limits).
  Legacy rows that were credited but left pending are repaired to `approved`
  when the count runs.
- **Badge updates immediately**: every review action (generic, manual, crypto
  slip, provider slip) awaits a badge refresh before re-rendering the list, and
  the badge also refreshes on window focus / visibilitychange. The badge is
  removed entirely when the count is 0 (never shows "0").
- Cache bump: account.js v134, extras.js v73, sw.js build `2026.12.16-1200`.

## What changed in 2026.12.16-1145

- **Provider-deposit verification is now slip-based, not TX-hash-based.** The
  "Did you send your crypto?" card (assets/account.js `renderVerify`) no longer
  asks for a transaction hash or calls `/api/verify-manual-deposit` /
  `/api/deposit-status` / TronScan. It has a payment-slip upload accepting
  images and PDF (client-side type/size check, 10 MB cap, image thumbnail or
  PDF chip preview), provider, network and amount (prefilled 100), and posts to
  `POST /api/provider-deposits`. Confirmation says the deposit is pending admin
  approval.
- **New Worker routes** (worker/app-worker.js, proxied no-store by _worker.js):
  `POST /api/provider-deposits`, `GET /api/provider-deposits/mine`,
  `GET /api/provider-deposits/:id`, `GET /api/admin/provider-deposits`,
  `GET /api/admin/provider-deposits/:id/slip`,
  `POST /api/admin/provider-deposits/:id/approve` (idempotent, credits via the
  ledger `PROVIDER_SLIP_DEPOSIT` entry + `creditAssetUnits`, reviewer, user
  notification, optional amount override) and
  `POST /api/admin/provider-deposits/:id/reject` (reason, no credit). Large
  slips (> ~1.2 MB base64) are stored in KV (`pslip:<uuid>`), smaller ones in
  the row. Table `provider_slip_deposits` + migration
  `cloudflare/migrations/2026-12-16-provider-slip-deposits.sql`.
- **Admin UI**: Admin → Deposits gets a "Provider deposits — payment slip
  review" card with user, provider, network, amount, slip thumbnail (click to
  enlarge; PDF opens in a viewer), submitted time, status and Approve & credit
  / Reject buttons. No on-chain check is done in this flow; the existing
  deposit review, manual-TX and crypto-slip sections are unchanged.
- Cache bump: account.js v133, deposit-ui.js v9, extras.js v72,
  internal-browser.js v9, sw.js build `2026.12.16-1145`.

## What changed in 2026.12.16-1130

- **Admin → Site version card auto-updates** (`assets/extras.js`): polls
  `/version.json?t=<ms>` with `cache: 'no-store'` every 30 s, and immediately on
  window focus / `visibilitychange` / `online`. Fields (version, published date,
  commit short hash, repo URL, account id, project, build files, download link)
  are patched in place only when they changed — no page reload, no re-render.
  Fetch failures keep the last good values and show a quiet "last checked" hint;
  the manual Refresh button still works. The timer stops when the card is
  detached (tab switch).
- **`/version.json` served by the edge with no-store** (`_worker.js`): read from
  the asset layer with a cache-busting key, merged with the running deployment's
  `CF_PAGES_COMMIT_SHA` when present, returned with
  `cache-control: no-store, no-cache, must-revalidate, max-age=0`, `pragma`,
  `expires: 0` and CDN no-store headers — never stale-cached.
- **"Download site version" actually works**: new `tools/build-site-archive.mjs`
  builds `download/assetpulse-site-latest.zip` (store/deflate ZIP, no deps) and
  `download/manifest.json` (version, commit, file count, sha256) before each
  deploy; wired into `.github/workflows/publish.yml` and `tools/publish.sh`.
  Generated files are git-ignored and ride along with the Pages upload.
- Cache bump: `extras.js` v71, `account.js` v132, `sw.js` build `2026.12.16-1130`.

## What changed in 2026.12.16-1110

- **Fixed `/signup` → sign-in redirect.** `_worker.js` asked Pages for
  `/login.html` and passed its `308 → /login` straight through, so every
  "Sign up" / "Create account" button landed on the sign-in page. It now serves
  the clean `/signup` asset (200, `no-store`) and keeps `?ref=` intact.
- **Restored `signup.html`** as the create-account page (`data-page="signup"`):
  full name, username, phone, email, country, password, email/Telegram
  verification choice, terms checkbox, hidden `ref` field and a "Sign in" link
  back to `/login`. It had been overwritten with a copy of `login.html`.
- `/login` still renders the sign-in form; the two pages cross-link both ways.
- Worker `PAGES` map no longer lists `/signup` twice.
- Cache bump: `app.js` v68 across all HTML, `sw.js` build `2026.12.16-1110`.

## What changed in 2026.12.15-0313

- **One funding card on `/buy-crypto`.** The legacy “Fund your account” card is
  gone: no asset picker, no amount/currency block, no copy-the-treasury-address
  block, no provider list and no “paste the transaction ID” step. `state.providers`,
  the provider fallback table (transak/guardarian/switchere/ramp/moonpay/mercuryo),
  the provider renderer and the provider noscript line were deleted with it.
- **The embedded Swapper Finance widget is the only on-chain path.** Five
  `<iframe>` embeds on `deposit.swapper.finance`, each locked to the real chain
  id, token contract and the EVM treasury
  `0xC52848f92e2a778E3099908F3e9c01c2106375E0` (`integratorId=5408498e9515abee661e`):
  USDT Polygon (137), USDT BNB Chain (56), USDC Base (8453), USDC Arbitrum
  (42161), USDC Ethereum (1). The USDT TRC-20 and BTC tabs, their panels and the
  non-EVM “send to this address instead” fallback are removed.
- **Pix is a tab in the same card.** It creates a BRL deposit through the
  existing `/api/deposits/pix/create`, shows the amount in BRL, the QR /
  copy-paste code when the checkout returns one, the checkout button, and polls
  `/api/deposits/pix/mine` with a bounded 15 × 5 s loop, an explicit “still
  waiting” message and manual re-check. `/pix-deposit.html` is unchanged.
- **Tier colour on the fund page.** `/buy-crypto` loads `assets/app-theme.css`
  and `assets/tier.js`, reads `/api/me` and calls `applyTierTheme()` +
  `tierPill()`; the Free palette is applied while loading and if the call fails.
  No new colours were invented — all surfaces read the shared `--t-*` tokens.
- **No hangs.** Every fetch has an AbortController timeout, every failure renders
  a specific message with a Retry control, the iframe has an explicit height, a
  15 s load watchdog and a retry / open-in-new-tab fallback, and an
  `unhandledrejection` listener surfaces anything that escapes.
- **Telegram posts are fail-safe.** Captions are truncated to 1024 and messages
  to 4096 with HTML sent only when every tag/entity parses; `sendPhoto` failures
  (bad upload, refused URL, unsupported bytes) fall back to `sendMessage` so the
  post still goes out; the real Telegram `description` is logged and stored in
  `tg_posts.error` instead of a generic failure. `TELEGRAM_BOT` token lookup also
  accepts a `bot`-prefixed or quoted value.
- **Old-build surfaces.** `assets/account.js` no longer advertises the provider
  list (it points at Swapper Finance + Pix) and no longer offers a BTC on-chain
  deposit; no HTML or client module mentions Transak or MoonPay. `old-version.html`
  is untouched (it is the domain-move notice, not a funding path) and is only
  reachable from the admin toggle.
- **Version stamping.** `tools/stamp-version.mjs` now writes the same version to
  `version.json`, `package.json` and `sw.js` (`SW_BUILD`); this build is
  `2026.12.15-0313` in all three. `account.js` cache key bumped 118 → 119.

### Verified on the live build (2026.12.15-0313)

- `/buy-crypto` **200** (37,804 bytes with a cache-buster), `/version.json` **200** (`2026.12.15-0313`),
  `/assets/tier.js` **200**, `/api/checkout/swapper` **200**, `/api/pix/config` **200**.
- Served `/buy-crypto` contains **0** case-insensitive occurrences of `transak`,
  `moonpay`, `trc-20`, `trc20` and `bitcoin`; **5** `<iframe>` tags / **5** distinct
  `deposit.swapper.finance` `src` URLs (chains 137, 56, 8453, 42161, 1, each once);
  the Pix tab (`id="tab-PIX"`, `id="panelPix"`) and the tier module
  (`assets/tier.js`, `applyTierTheme`) are present; `node --check` passes on the
  served inline module.
- `/api/checkout/swapper` returns **5** EVM assets with `evm: true` and the EVM
  treasury; no `TRC20`, `TRON` or `BTC` string remains in the response.
- Worker `app` answers on `https://app.assetpulse.workers.dev` (`/api/pix/config`
  **200**). `POST /api/webhooks/swapper` without a signature returns **401
  "Invalid webhook signature"** (not `503 "Webhook secret missing"`), which proves
  `SWAPPER_WEBHOOK_SECRET` is present.
- Telegram test post: **not sent** — `/api/admin/telegram/test` requires an admin
  session and returned **401** `{"ok":false,"error":"Please sign in to continue."}`
  from both the Pages host and the worker host. No admin credential exists in the
  sandbox, so the live post itself is unverified.

> **Deploy note.** `tools/publish.sh` ran twice by hand (deployments `17912c7f`
> then `74d7bd15`, versions `2026.12.15-0310/0311`), then the push to `main`
> triggered `.github/workflows/publish.yml`, which re-stamped and published
> `2026.12.15-0313` (deployment `3ffc0eb8`, commit `aee1eee`). That is the live
> stamp recorded above. The workflow also re-uploaded the same worker bundle
> (content-only PUT, deployment `668d6490-7104-4da2-9c35-2eab976222bf`).

## What changed in 2026.12.15-0140

- **Swapper Finance deposit widget** on `/buy-crypto`: one embed per EVM asset,
  each with the real chain id, token contract and the AssetPulse treasury wallet
  (`integratorId=5408498e9515abee661e`, `deposit.swapper.finance`). Selectable
  per network: USDT Polygon (137), USDT BNB Chain (56), USDC Base (8453),
  USDC Arbitrum (42161), USDC Ethereum (1). Tron and Bitcoin are not EVM — they
  show the treasury-address fallback and the page says why.
- **`/api/checkout/swapper`** returns the same table (public integrator id, token
  contracts, wallet per asset) for verification.
- **Payout-pool card PNG** (`/api/pool/card.png`) replaces the trend chart in the
  daily Telegram post: server-rendered 1000px card with the admin-panel title,
  explainer, "daily cap OFF — pool paid in full", and one row per settled day
  (70/20/10 donut, date, investor pool, rate, split amounts in blue/green/amber,
  net · capital · distribution status) built from `investor_pool_daily`.
- **Telegram**: the pool post uploads that PNG as a photo with the pool summary
  caption; the live crypto news post attaches the article image or a generated
  news card. Crons unchanged (`*/30` news desk, hourly pool scheduler).
- **Checkout**: multi-asset invoice API (create/status/signed webhook/admin list)
  and treasury vars `ADMIN_EVM_ADDRESS`, `ADMIN_USDT_TRC20_ADDRESS`,
  `ADMIN_BTC_ADDRESS` in Pages production + preview.
- Version constants aligned: `version.json`, `package.json`, `sw.js` all carry
  `2026.12.15-0140`.

## What changed in 2026.12.14-2020

- **Transak added as the sixth on-ramp provider and made the default** everywhere
  (provider table order, `AP_ONRAMP_DEFAULT_PROVIDER`, `pix_deposits.provider`
  default, create/providers routes, page default selection).
  URL: `https://global.transak.com/?apiKey=&defaultFiatCurrency=&defaultFiatAmount=`
  `&defaultCryptoCurrency=&networks=tron|bitcoin&walletAddress=`
  `&disableWalletAddressForm=true&productsAvailed=buy&themeColor=10b981&hideMenu=true`.
  Embeds only with `TRANSAK_API_KEY`; otherwise the in-app manual-payout panel.
- **Provider picker is a single-select checkbox dropdown** (listbox/option roles,
  one checked row, arrow keys + Enter + Escape, closes on outside click, works on
  mobile). The closed control and the summary keep provider + amount + asset
  visible.
- **Worldwide fund page**: no Brazil-only framing, 29 fiat currencies, and the
  default currency comes from the account's registered country
  (`users.country` → `GET /api/pix/fund-context`), with a geo fallback and USD
  for anything unknown. The page states the pre-selection and the user can
  change it.
- **Edge/Worker parity**: `_worker.js` answers `/api/pix/fund-context` itself and
  always returns all six providers with `frame_url`, `embed_mode`, `needs_key`,
  `key_env` and `prefill`; `worker/app-worker.js` carries the same logic and was
  redeployed (40 bindings and 4 crons unchanged).
- New placeholders only: `TRANSAK_API_KEY`, `TRANSAK_ACCESS_TOKEN`,
  `TRANSAK_WEBHOOK_SECRET`.
- Cache bump: `account.js` v118, `app.js` v66, `app-theme.css` v7.

## What changed in 2026.12.14-1900

- **Recovered the live build** (deploy `2026.12.14-1749`) back into git: every text
  asset was mirrored from the live site and the deployed Worker bundle
  (`worker/app-worker.js`) replaced the stale repo copy.
- **Privy removed completely**: `admin/privy.html`, `assets/privy-*.js|css`, the
  Privy migration/tooling, the `/admin/privy` route in `_worker.js` and the
  archived `PRIVY.md` are gone. No `privy` string remains in any served asset.
- **Dashboard overview** shows exactly one `Fund account` card (heading,
  description, button → `/buy-crypto`); the embedded-wallet / deposit /
  withdraw-USDT card is gone.
- **`/buy-crypto`**: asset choice (USDT-TRC20 primary, BTC secondary), USD/other
  fiat amount with a `$100` default and 50/100/250/500 quick chips, copyable
  admin address, five platforms and Proceed.
- **In-app provider popups**: every platform opens in an AssetPulse modal with an
  iframe and an amount/asset/currency header. `/api/deposits/pix/providers` now
  returns `frame_url`, `embed_mode`, `needs_key` and `prefill` per provider,
  built from the chosen asset + amount and the treasury payout address. Widget
  keys: `GUARDARIAN_WIDGET_TOKEN`, `MOONPAY_API_KEY`, `MERCURYO_WIDGET_ID`,
  `RAMP_HOST_KEY` (placeholders only in the repo). Providers that refuse framing
  stay inside the modal with a manual-payout panel and a clearly-marked
  last-resort checkout button.
- **Cache bump**: `sw.js` build constant and cache purge, `account.js` v117,
  `app.js` v65, `app-theme.css` v6 across every HTML page.

## Rules for every future build

1. Start from `git fetch --tags && git checkout latest-published` (or `main`).
2. Never revert to an older version tag; never deploy an exported ZIP over this repo.
3. Bump cache versions in HTML when JS/CSS changes (`account.js`, `extras.js`, `app.js`, `tier.js`, `app-theme.css`).
4. Publish with `tools/publish.sh` (stamps `version.json`), then update the table above.
5. The admin panel reads `/version.json` every 60 seconds, so the Site version page is always current.

## What is in this repository

- `*.html`, `assets/` — the published site (videos, images, scripts).
- `_worker.js` — Pages edge worker (routing, avatars, team routes).
- `worker/app-worker.js` — deployed API Worker bundle (Cloudflare `app`).
- `worker-patches/` — exact changes applied to that bundle, with dates.
- `tools/` — publish, stamp-version, healthcheck, backups, deploy helpers.
- `failover-worker/` — fallback gateway source.


---

## 2026.12.20-2100 — 1Shot embedded wallet + backend auto-verification + admin deposits seen

### Resume instructions for next agents
- Live base: version `2026.12.20-1145` (commit cd8bea7b) + this work (commit a9bb9fa44e6a97e15063e045bbd3ef3918f3cead). **Never rebuild from an older snapshot.**
- Deploy worker: `CLOUDFLARE_API_TOKEN=$CLOUD CLOUDFLARE_ACCOUNT_ID=e9df2ba58c4555fd121c9175630770ad node tools/deploy-worker.mjs` (content-only, preserves 48 bindings + 4 crons).
- Deploy Pages: `CLOUDFLARE_API_TOKEN=$CLOUD CLOUDFLARE_ACCOUNT_ID=e9df2ba58c4555fd121c9175630770ad npx --yes wrangler@3 pages deploy . --project-name assetpulse-app --branch main --commit-dirty=true` (or `bash tools/deploy-pages.sh`).
- DB: live Worker uses `DATABASE_URL` (Postgres via pgdb translation) with D1/Turso secrets still bound. New tables are created idempotently by `apOneEnsureSchema()`: `oneshot_wallets`, `oneshot_deposits`, `direct_deposits`; `deposits.seen_at` added. Live worker deployment `e59e58fa-e8eb-4ee2-a529-8d28c848eda8` (content-only, 48 bindings, 4 crons).
- New Worker endpoints (all auth-protected): `GET/POST /api/oneshot/wallet`, `GET /api/oneshot/balance`, `POST /api/oneshot/verify-tx` (alias `/api/oneshot/send`), `GET /api/oneshot/status`, `POST /api/deposits/direct/submit` (aliases `/api/deposits/verify-direct`, `/api/deposits/direct/verify`), `GET /api/deposits/direct/status`, `GET /api/deposits/direct/list`, admin `POST /api/admin/deposits/mark-seen`, `POST /api/admin/deposits/mark-all-seen`, `GET /api/admin/deposits/direct`, `POST /api/admin/deposits/direct/recheck`.
- Env: `BTC_ADMIN_ADDRESS` default `bc1qgulrm6namfdzczagdww6mfsps07379297z302f`; `ETH_ADMIN_ADDRESS` / `ARBITRUM_USDT_ADMIN_ADDRESS` default `0x72DC44Ca787d83F28349F658F63F2F0daA76c316`; `USDT_ARBITRUM_CONTRACT` default `0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9`; optional `ETHERSCAN_API_KEY` (verification uses public Ethereum/Arbitrum RPCs when absent).
- Frontend: `assets/oneshot.js` (bundled `assets/ows-provider.js` from `@1shotapi/ows-provider/evm`), loaded dynamically from `assets/account.js`; `assets/admin-deposits-extra.js` loaded by `admin.html`/`admin/deposits.html`; `assets/deposit-flow.js` adds the `1Shot wallet` payment option and `data-oneshot-hero` placeholder; `assets/extras.js` adds Mark as seen / Mark all as seen; `assets/account.js` adds `1SHOT` to dashboard asset dropdown and prefers `unseen_count` for the Deposits tab badge.
- Verification rules: USDT Arbitrum verified from tx receipt Transfer logs (contract/from/to/exact amount, status success); BTC via mempool.space (confirmed, >=2 conf); ETH via Ethereum RPC (success, to admin, value>0, >=12 conf) with Arbitrum fallback credited as ETH with wrong-network warning; credit only inside `apOneWithTx` transaction, status `CREDITED` guarded by unique tx hash / status update RETURNING id; cron `*/5` runs `direct_deposit_scanner` backup.


---

## 2026.12.20-2230 — 1Shot signup wallet creation, passkey login, live relayer fee quote

### Resume instructions for next agents
- Live base: version `2026.12.20-2100` (commit ccd9ace) + this work (commit d802490, live worker deployment 94b01290-ad1d-45fd-b99c-84cad1ed8a5b). Deploy worker: `CLOUDFLARE_API_TOKEN=$CLOUD CLOUDFLARE_ACCOUNT_ID=e9df2ba58c4555fd121c9175630770ad node tools/deploy-worker.mjs`; Pages: `CLOUDFLARE_API_TOKEN=$CLOUD CLOUDFLARE_ACCOUNT_ID=e9df2ba58c4555fd121c9175630770ad bash tools/deploy-pages.sh`.
- Signup: `assets/app.js` signup handler imports `assets/oneshot.js` and calls `window.__apOneShotSignup()` (opens 1Shot iframe, switchChain 42161, `eth_requestAccounts`, `POST /api/oneshot/wallet`) before redirecting; Skip/cancel continues signup and the dashboard retries wallet creation.
- Passkey login: `login.html` has `Sign in with 1Shot passkey` (`data-oneshot-login`). Flow: `POST /api/auth/oneshot/nonce` -> `personal_sign` with the 1Shot wallet -> `POST /api/auth/oneshot/login` with address, signature, message, nonce. Backend recovers the signer with bundled `@noble/curves`/`@noble/hashes` (`var __apEthSig` inlined in `worker/app-worker.js`), checks `oneshot_wallets` by address, enforces single-use nonce (`oneshot_login_nonces` table, 10 min TTL), and sets the normal `ap_session` cookie via `createSession`.
- Relayer fee: `GET /api/oneshot/fee-quote?amount=X` tries `ONESHOT_FEE_QUOTE_URL`/`ISHOT_FEE_QUOTE_URL` or `https://api.1shotapi.com/v1/relayer/fee-quote` + `/v1/fees/quote` (uses `ISHOT` secret as bearer if set), else falls back to live Arbitrum `eth_gasPrice` x 65,000 gas x ETH USD price (`source: "gas-estimate"`). Send modal shows fee + net amount and sends `net = amount - fee`.
- Tables added: `oneshot_login_nonces`. Existing `oneshot_wallets`, `oneshot_deposits`, `direct_deposits`, `deposits.seen_at` unchanged.


---

## 2026.12.21-0130 — Live 1Shot relayer fee quote (relayer_getFeeData)

### Resume instructions for next agents
- Live base: 2026.12.21-0050 (commit 9b61eda). Code commit 02a4bc1755158df62872441f95f707e272e19677; worker deployment 1fbbbfa8-b44a-4b17-9521-f5818d7a60b2. Worker deploy: `CLOUDFLARE_API_TOKEN=$CLOUD CLOUDFLARE_ACCOUNT_ID=e9df2ba58c4555fd121c9175630770ad node tools/deploy-worker.mjs`; Pages: `CLOUDFLARE_API_TOKEN=$CLOUD CLOUDFLARE_ACCOUNT_ID=e9df2ba58c4555fd121c9175630770ad bash tools/deploy-pages.sh`.
- Secrets: Worker `app` secrets `ISHOT` and `ONESHOT_API_KEY` added; Pages env vars `ISHOT` + `ONESHOT_API_KEY` (production + preview). Never print values.
- 1Shot public relayer: JSON-RPC POST `https://relayer.1shotapi.com/relayers` (override `ONESHOT_RELAYER_URL`). Methods: `relayer_getCapabilities(["0xa4b1"])` and `relayer_getFeeData({chainId:"42161", token:"0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9"})`. Returns `gasPrice` (wei), `rate` (USDT per ETH), `minFee` (USDT decimal floor), `expiry`, `context`, `feeCollector`, `targetAddress`. Fee = max(gasPrice * 65000 / 1e18 * rate, minFee).
- `GET /api/oneshot/fee-quote?amount=X` now returns `source: "oneshot-relayer"` with `quote_context` etc.; falls back to legacy API candidates then live Arbitrum gas estimate.
- ABI details from the ChatGPT link were not fetched/guessed; only the documented relayer fee API was used.


---

## 2026.12.21-0230 — 1Shot wallet creation moved to dashboard (post-signup)

### Resume instructions for next agents
- Live base: 2026.12.21-0130 (commit ea1bbd6). Code commit bb373ac05f08a227e64854b35a3ff0da4b98430b; worker deployment a839f55e-5979-4e1e-8439-6f94cce196aa. Deploy worker: `CLOUDFLARE_API_TOKEN=$CLOUD CLOUDFLARE_ACCOUNT_ID=e9df2ba58c4555fd121c9175630770ad node tools/deploy-worker.mjs`; Pages: `CLOUDFLARE_API_TOKEN=$CLOUD CLOUDFLARE_ACCOUNT_ID=e9df2ba58c4555fd121c9175630770ad bash tools/deploy-pages.sh`.
- Signup no longer opens the 1Shot iframe or passkey: `assets/app.js` sets `sessionStorage.ap_just_signed_up` and redirects directly to the dashboard/verify page.
- Dashboard (`assets/oneshot.js`): shows the 1SHOT balance card in a create-wallet state (`Create your 1SHOT wallet` + `Approve with passkey · Create 1SHOT wallet`) when no wallet exists; clicking opens the 1Shot iframe modal, switches to Arbitrum 42161, calls `eth_requestAccounts`, and saves via `POST /api/oneshot/wallet`. Retryable anytime (no auto-popup). New accounts default to the 1SHOT card.
- Asset query bumps: `app.js?v=77`, `oneshot.js?v=4`, `account.js?v=177`.
