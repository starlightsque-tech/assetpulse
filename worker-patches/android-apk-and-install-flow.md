# 2026-12-03 — real Android package + install flow

**Before.** Every “Install” control pointed at
`/download/assetpulse-latest.apk`, which did not exist: the Pages catch-all
answered with the app's HTML, so tapping Install downloaded a web page. The
store fallback (`app_store_url`) was empty and the Aptoide listing returned 404.

**Now.**

1. `download/assetpulse-latest.apk` is a real, signed package (com.assetpulse.app
   1.0.0, minSdk 23, targetSdk 34, INTERNET only) served as
   `application/vnd.android.package-archive`.
2. `assets/install.js` HEAD-probes the package once and only offers it when the
   response really is a package (`apk|android|octet-stream|zip`, or >400 KB).
   A 200 HTML answer is treated as missing, so a dead link can never be
   presented as an install.
3. The flow is: native PWA prompt → hosted APK (direct download + an
   “Installing Assetpulse” sheet that explains the unknown-sources prompt) →
   store link → per-device instructions.
4. `/api/public-config` exposes `apk: { url, name, version }`, driven by the new
   settings `app_apk_url`, `app_apk_name`, `app_apk_version` (Admin → Settings),
   so a new build can be pointed at a new file without a code change.

**Verify.**

```bash
curl -sI https://assetpulse-app.pages.dev/download/assetpulse-latest.apk | grep -i content-type
# content-type: application/vnd.android.package-archive
curl -s https://assetpulse-app.pages.dev/api/public-config | grep apk
```
