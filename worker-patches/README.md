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
