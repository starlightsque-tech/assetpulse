# WAB credibility upgrade

_Applied 2026-12-02 to the `app` Worker (version 336)._

Table `credibility_upgrades` (user_id, source, ref_id, release_amount, fee,
pay_address, status, slip, timestamps).

## Created automatically

- When an admin approves a withdrawal-limit verification (unfreezes), a
  `withdrawal` credibility record opens with `release_amount` = the frozen
  request amount and fee = max($10, 3%).
- When an admin marks an asset reversal `completed`, the ledger credit is **not**
  posted; instead a `reversal` credibility record opens with
  `release_amount` = the reversal amount.

`apCredibilityOpen()` also sends the "WAB credibility upgrade required"
notification linking to `/credibility`.

## User

- `GET /api/credibility` → latest record + the notice text.
- `POST /api/credibility/slip` stores the receipt and sets status `paid`.
- `/credibility` shows the notice, held amount, fee, company TRC20 address with
  Copy, slip upload and a chat link.

## Admin

- `GET /api/admin/credibility`
- `POST /api/admin/credibility/run` → status `approved`, posts a
  `credibility_upgrade` ledger row to **WAB** for `release_amount`, notifies the
  investor.

Admin → Credibility lists every record with slip viewer and Run.

## Build metadata

`version.json` + `tools/stamp-version.mjs`; the admin Site version tab reads it
(version, published date, repo URL, commit, Cloudflare account, Pages project).
