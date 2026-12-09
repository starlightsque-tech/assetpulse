# 2026-12-09 — upgrade requests: explicit defaults + atomic review

- `POST /api/upgrade/request` now writes `status = 'pending'` and
  `created_at = datetime('now')` explicitly. The Postgres copy of
  `upgrade_requests` has no working column defaults, so the old INSERT produced
  NULL status/created_at rows that never appeared as pending in the admin panel.
- `POST /api/admin/upgrades/review` claims the row with
  `UPDATE ... WHERE id = ? AND status = 'pending'` and checks `changes` before
  changing the user's tier. A double-tap/second tab gets a 409 and cannot apply
  the upgrade twice. Reject still stores the optional note and notifies the user.
- No other API behaviour changed. Content-only PUT preserved 32 bindings and 4
  cron schedules; deployment `18997be0-65fd-41c6-a1ce-bb0c74973e13`.
