# Body pictures embedded inline (2026-12-04)

Remote `<img>` URLs kept the picture dependent on the client loading an outside
file (Gmail/Outlook hide remote images until "Display images", and Brevo
re-proxies them). The picture now travels inside the message as an inline
(CID) part, so it renders inside the body immediately.

## What changed in `worker/app-worker.js`

| Area | Change |
| --- | --- |
| `apInlineImages()` (new) | Finds every `/api/email/image/<id>` picture in the outgoing HTML, loads the upload from KV, decodes it, adds it to the Brevo `attachment` array with a `contentId`, and rewrites the `<img src>` to `cid:<contentId>`. Caps: 10 images, 3 MB total; on any failure the original remote URL is kept. |
| `mail()` | Runs the HTML through `apInlineImages()` just before `sendMail`, and reports `res.inlineImages` (how many pictures were embedded). |
| Existing attachments | Admin-attached files (paperclip) are untouched and still arrive as normal attachments. |

## Verified

`POST /api/admin/email` with a body picture → Brevo's stored message shows
`<img src="cid:20261204.005607.1@mail.0" ...>` and `attachmentCount: 1`;
event log: `delivered` two seconds later.
