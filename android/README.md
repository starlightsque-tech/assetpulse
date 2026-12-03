# Assetpulse Android package

The installable Android app is a thin, secure WebView shell around the published
site (`https://assetpulse-app.pages.dev`). It is **not** a second codebase: every
page, fix and deploy of the web app shows up in the app immediately.

| Field | Value |
|---|---|
| Package | `com.assetpulse.app` |
| Version | 1.1.0 (versionCode `202612032`) |
| Min / target SDK | 23 / 34 |
| Permissions | `INTERNET` only |
| Served at | `/download/assetpulse-latest.apk` |
| Update manifest | `/download/assetpulse-version.json` |
| Signing key | `android/keys/assetpulse-release.keystore` (alias `assetpulse`, store & key password `assetpulse2026`) |

## Behaviour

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
  with a completion notification; tapping that notification installs it. "Later"
  remembers the skipped code so it is not asked again for that version.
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
