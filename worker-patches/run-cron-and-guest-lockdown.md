# run-cron route + no anonymous guest accounts

_Applied 2026-12-02 to the `app` Worker (version 323)._

## 1. `/api/admin/run-cron` was unreachable

The admin block `if (path.startsWith("/api/admin/"))` runs its own handler and
ends with `Admin route not found`, so the `run-cron` branch declared after it
never matched. The guard now excludes it:

```js
if (path.startsWith("/api/admin/") && path !== "/api/admin/run-cron") {
```

`POST /api/admin/run-cron {"cron":"*/10 * * * *"}` now returns `{ok:true}` and
runs `scheduled()` with that expression.

## 2. Anonymous chat no longer creates users

`/api/chat/guest` used to `INSERT INTO users` a
`guest-<token>@support.assetpulse.local` row on every anonymous visit (173 rows
were found and removed). The handler now stops before the insert:

```js
return json3({
  ok: false,
  code: "signup_required",
  error: "No account found. Please sign up or contact Admin.",
}, 401);
```

Signed-in support chat, the support worker's auto-replies, screen control and
its knowledge base are untouched.

## 3. Restored data

- `Mauro` (`maurosouza123456789012345@gmail.com`, id 1002921) existed only in the
  D1 copy; his row (password hash + salt), his $1,140.18 capital ledger entry and
  two notifications were restored into the live database.
- The 173 guest rows were exported to `removed-guest-accounts.json` before
  deletion (users, their threads and messages).
