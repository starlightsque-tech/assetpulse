# Assetpulse Android package

The installable Android app is a thin, secure WebView shell around the published
site (`https://assetpulse-app.pages.dev`). It is **not** a second codebase: every
page, fix and deploy of the web app shows up in the app immediately.

| Field | Value |
|---|---|
| Package | `com.assetpulse.app` |
| Version | 1.2.6 (versionCode `202612040`) |
| Min / target SDK | 23 / 34 |
| Permissions | `INTERNET`, `CAMERA`, `RECORD_AUDIO`, `REQUEST_INSTALL_PACKAGES` |
| Served at | `/download/assetpulse-latest.apk` |
| Update manifest | `/download/assetpulse-version.json` |
| Signing key | `android/keys/assetpulse-release.keystore` (alias `assetpulse`, store & key password `assetpulse2026`) |

## Behaviour

- **Bybit and Bitget stay in-app.** The `AssetPulseAndroid` bridge exposes
  `openEmbeddedWebView(url, title)` / `closeEmbeddedWebView()`. The embedded
  WebView is docked below the AssetPulse header (64dp), has JavaScript, DOM
  storage, database, multiple windows and third-party cookies enabled, keeps
  every http/https navigation inside itself, and handles `window.open` /
  `target=_blank` in the same WebView. Older APKs that only expose
  `openInternalBrowser` are also handled by the web app's legacy bridge path.

- Loads the live site; the session cookie survives restarts (DOM storage + cookies on).
- File uploads work (`<input type=file>` → system file picker), so payment slips
  and avatars upload like in the browser.
- The app's own hosts stay inside the WebView; every other link opens in the
  device browser. `tel:`, `mailto:`, `tg:` and `whatsapp:` hand off to their apps.
- The user agent carries `AssetpulseApp/1.0`, which the site detects: the install
  banner and "Install app" prompts disappear once the app is running.
- Hardware back navigates the web history before leaving the app.
- **In-app update check**: on launch and on resume (at most every 6 h) the app
  reads `/download/assetpulse-version.json`. When `versionCode` there is higher
  than the one compiled into the running app, it shows an "Update available"
  dialog with the version, notes and a **Download update** button. The download
  goes through Android's DownloadManager into `Downloads/Assetpulse-<version>.apk`
  with a completion notification. **Update now** is one tap: the download starts,
  a broadcast receiver waits for it, and when it lands the app opens Android's
  installer itself (APK handed over through a small `ApkProvider`, the
  framework-only equivalent of androidx FileProvider) — no notification tapping.
  If Android has not allowed installs from Assetpulse yet, the app sends the
  operator to that one setting, then the next tap installs. "Later" remembers the
  skipped code so it is not asked again for that version.
- The user agent ends with `AssetpulseApp/<versionName> (<versionCode>)`, so the
  site can show the running build (Admin → Settings prints it next to the live
  package line and can compare it with the published one).
- The install banner on the website shows the published version
  (`Latest version 1.2.1`, from `/download/assetpulse-version.json`) before the
  visitor taps Install.
- A proper adaptive launcher icon (all densities + round) and a splash screen:
  a themed window background for cold start plus an in-app logo overlay that
  fades out when the first page finishes loading.

## Rebuild

```bash
ANDROID_HOME=/path/to/android-sdk JDK=/path/to/jdk-17 ./android/build.sh
```

`build.sh` compiles, dexes, packages, aligns, signs, writes
`download/assetpulse-latest.apk` **and** regenerates
`download/assetpulse-version.json` (versionCode, versionName, size, sha256,
url, notes) from the manifest, so the update check can never disagree with the
published package. Bump `android:versionCode` (and `VERSION_CODE` in
`MainActivity.java`) for every release. Keep `android/keys/` with the project:
Android will only install an update over the existing app when it is signed by
the **same** key, so losing it means users must uninstall first.

## Publishing

The APK is a normal file in the repository, so `tools/publish.sh` (or
`wrangler pages deploy .`) uploads it with the site. Cloudflare serves it as
`application/vnd.android.package-archive`, and `assets/install.js` probes that
before offering the download.

## Signing key — read this before every release

`android/keys/assetpulse-release.keystore` is the **only** key that can update
the installed app.

- Alias `assetpulse`, store password and key password `assetpulse2026`.
- Certificate SHA-256 `8397cfba9c1ccd36446b5e3cd0ef2df87b3cb4ccfc9815d9c1f4c0d2136926b0`.
- Android refuses an update signed by a different key, so losing this file means
  every user must uninstall the app before installing the new one.
- Never regenerate it, never rotate it casually, and keep a backup outside the
  repository. Treat it as a production credential even though the app is a
  WebView shell.

## Release checklist

1. **Bump the version in both places** — they must match, or the app will offer
   itself an update it already has:
   - `android/AndroidManifest.xml`: `android:versionCode` (monotonic, e.g.
     `202612033`) and `android:versionName` (e.g. `1.1.1`).
   - `android/src/com/assetpulse/app/MainActivity.java`: `VERSION_CODE` and
     `VERSION_NAME` — same values.
2. **Rebuild and sign:**
   `ANDROID_HOME=/path/to/android-sdk JDK=/path/to/jdk-17 ./android/build.sh`
   It writes `download/assetpulse-latest.apk` and regenerates
   `download/assetpulse-version.json`. Confirm `apksigner verify` prints the same
   certificate SHA-256 as above.
3. **Verify the published manifest against the file** — the sha256 and size in
   `download/assetpulse-version.json` must be that of the APK you just built
   (and after deploy, of the file the CDN serves):
   ```bash
   sha256sum download/assetpulse-latest.apk
   python3 -c "import json;print(json.load(open('download/assetpulse-version.json'))['sha256'])"
   curl -s https://assetpulse-app.pages.dev/download/assetpulse-version.json | grep sha256
   ```
   The three values must be identical, and `versionCode` must be **greater** than
   the previous release.
4. **Deploy:** `tools/publish.sh` (or `wrangler pages deploy . --project-name
   assetpulse-app`) — the APK, the manifest and the site go out together, so the
   install buttons and the in-app updater always see the new build.
5. **Check the update path:** open the app with the previous build installed —
   the "Update available" dialog must appear within one resume, then
   "Download update" must fetch `Assetpulse-<version>.apk`.

Installed users get the in-app prompt automatically (launch / resume, at most
every 6 hours). Browser users always download the latest package because the
install button resolves `/download/assetpulse-version.json` first and appends its
`versionCode` to the download URL.
