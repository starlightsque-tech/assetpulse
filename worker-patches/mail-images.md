# Pictures in admin email (2026-12-04)

Pictures inserted in the email studio reached the inbox as a broken-image icon
with the file name as the alt text.

## Cause

`POST /api/admin/mail/asset` stores the upload in KV **as base64 text**
(`mailfile:<id>` / `site:card-sample`). The read endpoints fetched that value
with `{ type: "arrayBuffer" }` and streamed it straight back with
`content-type: image/...`. The bytes sent to the client were therefore the
ASCII base64 characters, not the image, so every client failed to decode it.

Verified before the fix:

```
$ curl -o img.bin https://assetpulse-app.pages.dev/api/email/image/<id>
$ file img.bin
img.bin: ASCII text, with no line terminators
```

## What changed in `worker/app-worker.js`

| Area | Change |
| --- | --- |
| `apB64Bytes()` (new) | Decodes a stored base64 payload (data-URL prefix and whitespace tolerated) into a `Uint8Array`. |
| `GET /api/email/image/:id` | Reads the KV value as text, decodes it, and returns the real image bytes with the stored mime type, `content-length`, long immutable caching and `X-Content-Type-Options: nosniff`. |
| `GET /api/card-sample` | Same decode, so the admin-uploaded card picture actually renders on `card.html`. |

## Verified

Upload → send through `POST /api/admin/email` → the URL returns
`200 image/jpeg 126742` identical byte-for-byte to the uploaded file
(`cmp` clean, `file` reports a real JPEG), and Brevo reports `delivered`
then `opened`.

## Note

Mail clients still hide remote images until the recipient allows them the
first time; the image is now served correctly so it shows as soon as they do.
Everything the studio inserts (body pictures, brand images, logo) is absolute
`https://assetpulse-app.pages.dev/api/email/image/...`, which is public and
does not require a login.
