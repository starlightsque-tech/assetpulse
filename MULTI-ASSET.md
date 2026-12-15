# Multi-asset checkout, treasury addresses and the Telegram image reports

Ported from the recovered `AssetPulse-Multi-Asset-Updated` bundle into the live
architecture (static Pages app + advanced-mode `_worker.js` + API Worker `app`).
The bundle was a 16-file recovery draft; its Next.js routes could not be served
by this project (no Next runtime, `functions/` is not compiled in advanced
mode), so its behaviour lives in the API Worker instead.

## Treasury addresses (PUBLIC deposit addresses — never private keys)

| Env var | Value | Used for |
|---|---|---|
| `ADMIN_EVM_ADDRESS` | `0xC52848f92e2a778E3099908F3e9c01c2106375E0` | USDT on Polygon, USDT on BNB Chain, USDC on Base, USDC on Arbitrum, USDC on Ethereum |
| `ADMIN_USDT_TRC20_ADDRESS` | `TRDoyv5KV1DgVzcy9c7DHrfH7x1binbdfs` | USDT TRC-20 |
| `ADMIN_BTC_ADDRESS` | `bc1qgulrm6namfdzczagdww6mfsps07379297z302f` | Bitcoin on-chain |

Set in: Pages project `assetpulse-app` (production **and** preview, applied by
`.github/workflows/publish.yml` through the Pages API), `wrangler.toml`,
`.dev.vars.example`, `.env.example`, and `workers/onchain-watcher/wrangler.toml`.
The API Worker also carries the same public values as code defaults, so a
missing dashboard var can never make checkout fail closed with “address missing”.

## Endpoints added to Worker `app`

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/checkout/assets` | seven assets + the treasury address each one settles to |
| POST | `/api/checkout/create` | `{ title?, amountUsd, asset }` → invoice id, exact expected amount, settlement address |
| GET | `/api/invoices/:id/status` | invoice status / tx hash |
| POST | `/api/webhooks/swapper` | HMAC-SHA256 signed webhook (`x-swapper-signature`, hex **or** base64) → marks PAID, idempotent |
| GET | `/api/admin/invoices` | admin reconciliation list + summary (admin session) |
| GET | `/api/pool/chart.png` | server-rendered daily payout-pool analysis chart (PNG) |

Table: `checkout_invoices` (created idempotently by the Worker and by
`cloudflare/migrations/2026-12-15-checkout-invoices-multi-asset.sql`).

## Telegram image posts

* **Daily investor-pool report** — `buildPoolPost` now returns an image
  descriptor; `postToChannel` renders `apPoolChartPng` from the same
  `investor_pool_daily` settlement row the Invest page reads and uploads the
  bytes with `sendPhoto` (multipart/form-data), caption = the report text.
* **Live crypto news** — the first story's `og:image` is downloaded and posted as
  the photo; if the publisher exposes no image, a branded card
  (`apNewsCardPng`) with the real headline is generated. No placeholder, no hotlink.
* Captions are capped at Telegram's 1024 characters; longer reports are posted
  in full as a reply under the picture.
* Cron: `*/30 * * * *` runs the live news desk; `0 * * * *` runs the daily
  scheduler (pool hour from settings, default 07:00 UTC) plus a catch-up so a
  missed pool slot still posts once per UTC day.

## Swapper Finance deposit widget (2026-12-15)

`buy-crypto.html` embeds the Swapper deposit widget once per EVM asset, each with
its real chain id, token contract and the treasury wallet:

| Asset | Chain ID | Token contract | Wallet |
|---|---|---|---|
| USDT Polygon | 137 | `0xc2132D05D31c914a87C6611C10748AEb04B58e8F` | `ADMIN_EVM_ADDRESS` |
| USDT BNB Chain | 56 | `0x55d398326f99059fF775485246999027B3197955` | `ADMIN_EVM_ADDRESS` |
| USDC Base | 8453 | `0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913` | `ADMIN_EVM_ADDRESS` |
| USDC Arbitrum | 42161 | `0xaf88d065e77c8cC2239327C5EDb3A432268e5831` | `ADMIN_EVM_ADDRESS` |
| USDC Ethereum | 1 | `0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48` | `ADMIN_EVM_ADDRESS` |

Tron (TRC-20) and Bitcoin are not EVM: the page shows the treasury address
fallback for those and says so — no fake iframe. `/api/checkout/swapper` returns
the same table (integrator id public) for verification and for other pages.

## Payout-pool card image

`/api/pool/card.png` renders the admin panel's payout-pool card server-side from
the last three `investor_pool_daily` rows (donut per day, rates, 70/20/10 split,
net/capital/status). The daily Telegram pool post attaches that PNG with the
pool summary as its caption; `/api/pool/chart.png` remains as the trend chart.
