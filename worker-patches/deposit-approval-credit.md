# 2026-12-03 — deposit approval credits the balance and never returns Internal error

**Symptom.** The admin pressed **Approve** on a processing deposit and got
`Internal error`. After a page refresh the deposit showed **approved** and the
investor's history agreed, but the amount was never added to the investor's
balance and no approval notification (in-app, Telegram or email) was sent.

**Cause.** `POST /api/admin/deposits/review` credited the balance with

```sql
INSERT INTO asset_balances (user_id, asset, amount) VALUES (?, ?, ?)
ON CONFLICT(user_id, asset) DO UPDATE SET amount = amount + excluded.amount
```

The live database is Postgres (Neon via Hyperdrive). `ON CONFLICT (user_id,
asset)` needs a matching unique constraint; when the insert raised, the whole
handler threw and the Worker answered `500 {"error":"Internal error"}`. Because
`env.DB.batch()` on Postgres runs statement by statement (it is **not** a
transaction), the status `UPDATE` had already committed, while the balance
insert, the ledger note, both notifications and the email never ran.

**Fix.**

1. `creditAssetUnits()` no longer depends on an `ON CONFLICT` constraint:
   `UPDATE … WHERE user_id = ? AND UPPER(asset) = ?` first, and only insert when
   no row was changed (retrying the update if a concurrent insert wins).
2. The approval claims the deposit first with
   `UPDATE deposits SET status='approved', credited_at=datetime('now')
    WHERE id=? AND credited_at IS NULL`, then credits. A retry can therefore
   never credit twice, and a failed credit rolls `credited_at` back so the
   admin can press **Credit balance** again.
3. Notifications, email and slot renewal are each wrapped in their own
   `try/catch`, so one failing channel cannot turn a successful credit into an
   error. `deposits.credited_at` is added with
   `ALTER TABLE deposits ADD COLUMN IF NOT EXISTS credited_at TEXT`.
4. Admin → Deposits shows **Credit balance** on an approved deposit that has no
   `credited_at`; `POST /api/admin/deposits/review` now accepts
   `action: "credit"` for those legacy rows (it recognises an older credit by
   its `deposit_note` ledger row first, so nothing is added twice).
5. Fiat / gift-card deposits (no coin price) are credited at their recorded
   `usd_value` instead of `amount × price = 0`, with `USDT` as the asset.

**Verification.** Approve a processing deposit: the toast reports the credit,
the investor's deposit balance rises immediately, `deposits.credited_at` is
set, and the in-app notification plus the approval email go out.
