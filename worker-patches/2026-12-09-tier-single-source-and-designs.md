# 2026-12-09 — tier is the live users row; tier-specific designs

## The bug

An admin approval wrote `users.tier` correctly, but `currentUser()` answered from
the KV session mirror (`auth:sess:<token>`) that is written at sign-in. `/api/me`
therefore kept returning the tier captured at sign-in — Premium — while the
approval notice (built from `req.to_tier`) said UNLIMITED and no design changed.
The browser could also fall back to a per-tab `ap_snap:v1:/api/me` snapshot
(resilience.js) when a request failed, which had the same effect.

## Server (`worker/app-worker.js`)

* One canonical map `TIER_LABELS = {free:Free, premium:Premium, supreme:Supreme,
  unlimited:VIP}` plus `tierLabelOf()` / `tierRankOf()`. `/api/me`, `/api/limits`
  and `/api/upgrade` return `tierName` (+ `tierRank`), and the approval
  notification/email use the same label instead of `to_tier.toUpperCase()`.
* `currentUser()` now re-reads the mutable `users` row (indexed `WHERE id = ?`)
  instead of trusting the KV snapshot; the snapshot is only a fallback when the
  database read fails, and it is refreshed when tier/verification changed.
  `/api/me` passes `{fresh:true}` (no in-isolate reuse), every other request
  reuses the result for at most 3 s. The approval handler drops that entry.
* No schema change, no route change, no new binding.

## Browser

* `assets/tier.js` — shared tier identity, badge icon, pill markup and
  `applyTierTheme()` (sets `data-tier`/`tier-*` on <html> and <body>).
* `resilience.js` — `/api/me`, `/api/limits`, `/api/upgrade`, `/api/notifications`
  and `/api/session` are never cached or replayed from a tab snapshot; old
  identity snapshots are deleted on load. `fresh:true` bypasses the snapshot.
* `account.js`/`extras.js`/`app.js` render the pill from `tierName` only (no
  per-page label map), and the dashboard, drawer, settings card and upgrade band
  all use it.
* `assets/app-theme.css` — one `data-tier` theme: Free (light/single accent),
  Premium (navy + gold, serif display), Supreme (near-black purple/emerald
  frosted glass), VIP (near-black neon aurora, monogram, micro-interactions).
  Layout/spacing unchanged; `prefers-reduced-motion` disables the aurora.
* Cache bumps: account.js 108, app.js 60, extras.js 61, book 29, invest-card 36,
  ledger-card 37, portal-admin 30, resilience 3, app-theme 5.

## Proof

`work/tier-freshness-test.mjs` runs the real bundle against a mock DB/KV where
the mirror says Premium and the row says VIP → `/api/me` answers VIP on the next
request (and falls back to the mirror only when the row read fails).
`work/verify-tier-flow.mjs` drives a 390×844 browser: premium → approve in the
admin panel → Supreme → approve → VIP → downgrade → Free, with a planted stale
`ap_snap:/api/me` entry, plus drawer/settings pills.

## Deploy

Content-only PUT (`tools/deploy-worker.mjs`), 32 bindings / 4 crons preserved;
`tools/publish.sh` for Pages.
