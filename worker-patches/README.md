# Worker patches applied to production

The Assetpulse Worker (`app`) is deployed directly to Cloudflare; its source is
not in this repository. This folder documents every patch applied to it, so the
state can be reproduced.

## 2026-11-29 — signup survives an exhausted D1 daily row-read limit

**Symptom.** During a D1 quota blackout, sign-up failed with the raw D1 error.
Every other query in the handler was wrapped in `limitError(e)` guards, but
`uniqueUsername()` and `uniqueRefCode()` ran their uniqueness `SELECT`s
unguarded. The thrown quota error escaped the handler and became a 500.

**Fix.** Both probes now catch a limit error and return a random-suffixed
candidate without reading the database (`app-worker-patched.js`, applied through
the content-only endpoint). The `UNIQUE` index on `users.username` and
`users.referral_code` still guarantees a collision cannot be committed; a
non-quota error is still raised.

**Verification.** `tools/patch-signup.mjs` applied to the deployed bundle, plus
`tools/signup-patch-test.mjs` which proves the patched functions return a
candidate under a simulated quota error, still return the plain candidate when
the DB is healthy, and still raise a non-quota error.

**How it was uploaded** (bindings, 10 secrets, static-assets binding and the
three cron schedules all preserved — verified after upload):

```bash
# metadata part must declare the module entry point
python3 - <<'PY'
import json
js = open('/tmp/worker-patched.js','rb').read()
b = '----apboundary'
meta = json.dumps({"main_module":"worker.js"}).encode()
body = (b'--'+b.encode()+b'\r\nContent-Disposition: form-data; name="metadata"\r\n\r\n'+meta+b'\r\n'
      + b'--'+b.encode()+b'\r\nContent-Disposition: form-data; name="worker.js"; filename="worker.js"\r\n'
      + b'Content-Type: application/javascript+module\r\n\r\n'+js+b'\r\n'
      + b'--'+b.encode()+b'--\r\n')
open('/tmp/put.multipart','wb').write(body)
PY
curl -X PUT -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" \
  -H 'content-type: multipart/form-data; boundary=----apboundary' \
  --data-binary @/tmp/put.multipart \
  "https://api.cloudflare.com/client/v4/accounts/$CLOUDFLARE_ACCOUNT_ID/workers/scripts/app/content"
```

Do **not** use `application/javascript` — this is an ES-module Worker and it
will be parsed as a classic script and rejected.

## 2026-12-04 — the support widget needs a truthful "operator online"

**Symptom.** The floating Brevo chatbox is meant to replace the in-app Support
button while an operator is live, but the Support button stayed on screen with
the switch ON and an operator logged in.

**Cause.** `support_presence` was only stamped by `GET /api/admin/chat`, i.e.
only when an operator had the dock's inbox tab open. An operator simply using
the app (dashboard, settings, any page) wrote nothing, so `supportPresence()`
returned 0 and the app fell back to the Support button.

**Fix.** Two additive changes to the deployed bundle (`worker/app-worker.js`):
- `GET /api/me` stamps `support_presence` when the caller's role is `admin`, so
  any page of the app held open by an operator is a heartbeat.
- `GET /api/public-settings` returns `support: { online, brevo_id }` so the
  widget can read both the admin switch and live availability in one
  unauthenticated call (works for signed-out visitors too).

**How it was uploaded.** Content-only PUT to
`/accounts/<id>/workers/scripts/app/content` with the multipart metadata part
declaring `{"main_module":"worker.js"}` and the file part typed
`application/javascript+module`. Bindings were verified after upload: 32
bindings intact (D1 `DB`, `BOOK_DB`, KV `CACHE`, Hyperdrive, 27 secrets) and the
`fetch` + `scheduled` handlers present.
