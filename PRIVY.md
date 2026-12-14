# Privy login, embedded wallets, deposits and withdrawals

Status: built 2026-12-14. This document is the operator guide for the Privy
integration in this repository.

## What is in the build

| Layer | File | Notes |
|---|---|---|
| Login / wallet / deposit / withdraw UI | `src/privy/entry.jsx` → **committed** `assets/privy-app.js` | React island bundled with esbuild. Pages has no build command, so the bundle is committed. |
| Island styling | `assets/privy.css` | Scoped `.pv-*` classes; charcoal / gold / black, AssetPulse branding only. |
| Login page | `login.html` | Replaced the password form with the Privy island (email code + Google). `/signup` maps to the same page because Privy creates the account on first login. |
| Wallet card | `dashboard.html` | TRON + EVM embedded addresses, copy buttons, live USDT balances fetched server-side. |
| Onramp | `deposit.html` | Amount, country, PIX / bank / card, fee estimate, admin wallet, “You pay … → you receive …” explainer. Sits above the existing crypto deposit flow. |
| Withdrawal | `withdraw.html` | USDT amount + `T…` / `0x…` address, pending row, admin approval. Sits above the existing withdrawal flow. |
| Admin console | `admin/privy.html` + `assets/privy-admin.js` | Pending deposits with Tronscan links, approve/reject (reuses the existing audited `/api/admin/deposits/review`), withdrawals + “mark sent” with tx hash, detected on-chain transfers. Linked from the main admin header as **Privy deposits**. |
| Worker routes | `worker/app-worker.js` (patch source: `worker-patches/2026-12-14-privy.js`) | JWT verification, Privy API calls, deposits, withdrawals, webhook, TronGrid poll. |
| D1 | `cloudflare/migrations/2026-12-14-privy-wallets-deposits.sql` | `privy_accounts`, extra `deposits` / `withdrawals` columns, `privy_chain_events`, `privy_webhook_events`. |

Rebuild the island only when `src/privy/*` or `assets/privy.css` changes:

```bash
npm install
npm run build:privy      # writes assets/privy-app.js
```

## Worker secrets (Cloudflare → Worker `app` → Settings → Variables)

| Name | Required | Purpose |
|---|---|---|
| `PRIVY_APP_SECRET` | **yes** | Server-side Privy API calls (user lookup, Tron wallet creation, balances). Never shipped to the browser. |
| `PRIVY_WEBHOOK_SECRET` | recommended | `whsec_…` svix signing key. The webhook returns 503 until it is set. |
| `PRIVY_ADMIN_EMAIL` | optional | Locks `/api/privy/admin/*` to one admin email. Unset = any `role = admin` account. |
| `TRON_PRO_API_KEY` | optional | Higher TronGrid rate limits for the admin-wallet poll. |

The GitHub Actions publish workflow sets the first two from repository secrets
`PRIVY_APP_SECRET` / `PRIVY_WEBHOOK_SECRET` when present; otherwise set them in
the Cloudflare dashboard.

## Security model

- Every `/api/privy/*` call except the public config and the svix webhook
  requires `Authorization: Bearer <Privy access token>`.
- The token is verified against the app JWKS
  (`https://auth.privy.io/api/v1/apps/cmxmdckq2002v0gjyra7ofd8j/jwks.json`):
  ES256 signature, `iss = privy.io`, `aud = app id`, `exp` in the future.
- `sub` (the Privy DID) is the only identity used. Addresses and balances are
  loaded from Privy server-side, never trusted from the request body.
- The Privy login also creates the existing HttpOnly AssetPulse session, so all
  legacy pages (`/dashboard`, `/history`, plans, settings, admin) keep working.
- A user only ever reads rows filtered by their own `privy_user_id` / `user_id`.
- Deposits are capped at 10 per user per rolling 24 hours (HTTP 429).
- Approval still requires the existing `role = admin` check and, when
  `PRIVY_ADMIN_EMAIL` is set, that exact email.
- Withdrawals hold the USDT from `asset_balances` at submission; a rejected row
  is refunded, a sent row stores the transaction hash.
- App Secret is never referenced in frontend code or the committed bundle.

## API routes

| Route | Auth | Purpose |
|---|---|---|
| `GET /api/privy/config` | public | App id, admin wallets, countries, limits. |
| `POST /api/privy/session` | Privy bearer | Link/create the local user, create the Tron wallet if missing, set the session cookie. |
| `GET /api/privy/me` | Privy bearer | Account, wallet addresses, Privy USDT balances, pending count. |
| `GET /api/privy/balance` | Privy bearer | Live wallet balances only. |
| `GET/POST /api/privy/deposits` | Privy bearer | List / create a pending deposit. |
| `GET/POST /api/privy/withdrawals` | Privy bearer | List / create a pending withdrawal (funds held). |
| `GET /api/privy/admin/deposits` | admin cookie | Privy deposits with user email. |
| `GET /api/privy/admin/chain-events` | admin cookie | TronGrid transfers into the admin wallet. |
| `POST /api/privy/admin/withdrawals/sent` | admin cookie | Mark sent + tx hash + notify user. |
| `POST /api/privy/webhook` | svix signature | Store events; mark a deposit `onramp_status = confirmed` when a tx hash matches. |

Cron: the existing `*/10 * * * *`, `0 * * * *` and `*/30 * * * *` schedules now
also poll TronGrid for USDT transfers into
`TDU1sfxkTUP7KA1wcmks8BmbEA3nrHJsZk` and record them in `privy_chain_events`.

## Privy dashboard settings still required (cannot be done via this repo)

1. **Google OAuth** is currently `false` on the Privy app. The login page has a
   Google button, but Privy will reject it until Google is enabled in
   Dashboard → Authentication.
2. **Fiat onramp is currently disabled** (`fiat_on_ramp_enabled: false`) and the
   only configured method is MoonPay card. Enable **Meld** (PIX/BRL and global
   bank rails), **MoonPay** and **Stripe** under Dashboard → Funding, and finish
   Meld KYB. Until then the Meld/MoonPay/Stripe buttons open a provider window
   that will report no quotes.
3. **Webhook**: add `https://assetpulse-app.pages.dev/api/privy/webhook` under
   Dashboard → Configuration → Webhooks, enable wallet/transaction events, and
   copy the signing key into `PRIVY_WEBHOOK_SECRET`.
4. **Tron**: the app's embedded wallet config lists Ethereum and Solana. Tron is
   supported by Privy at Tier 3; the Worker creates the Tron wallet with
   `POST /v1/wallets` on first login. If your Privy plan/app has Tron disabled,
   the account still works with the EVM wallet and the Worker logs the failure.

## Known API limits / spec deltas

- **Onramp destination**: Privy's onramp can deliver directly to an arbitrary
  `destination.address` (used here: the admin EVM wallet
  `0xF7e042300E14245dD218708D048a8fBc2F9226e1`, USDT on Ethereum). It cannot
  deliver to a TRON address. The TRON admin wallet is used for the manual
  USDT/TRC20 path and for Tronscan verification.
- **NGN**: Privy's fiat-currency list has no NGN, so a Naira bank onramp is not
  possible through this API. The UI says so and offers card / TRON USDT.
- **Provider order**: one call cannot cascade Meld → MoonPay → Stripe. The UI
  defaults to Meld (PIX/bank) and exposes MoonPay and Stripe buttons. Each
  provider must be enabled in the Privy dashboard first.
- **Fees**: the provider's final quote is only available inside the funding
  window. The on-page breakdown is explicitly labelled an estimate (1.5%
  provider, $1 network, $0 AssetPulse).
- **Auto-send withdrawals**: not implemented by design. The admin sends from the
  Privy dashboard/manual wallet and records the tx hash; no server-side signing
  key or policy quorum is created.
- **Webhook event name**: Privy's transaction events are `transaction.confirmed`
  / `wallet.funds_deposited`; the endpoint accepts either and stores the raw
  payload. Matching is by transaction hash.
