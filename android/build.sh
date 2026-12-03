#!/usr/bin/env bash
# Rebuild the Assetpulse Android package (WebView wrapper) and publish it.
#
#   ANDROID_HOME=/path/to/sdk JDK=/path/to/jdk ./android/build.sh
#
# Output: download/assetpulse-latest.apk  (served at /download/assetpulse-latest.apk)
#
# The signing key in android/keys/ MUST be kept with the app: Android only
# installs an update over an existing app when it is signed by the same key.
set -euo pipefail
cd "$(dirname "$0")/.."
SDK="${ANDROID_HOME:?set ANDROID_HOME}"
JDK="${JDK:?set JDK}"
BT="$SDK/build-tools/34.0.0"
AJ="$SDK/platforms/android-34/android.jar"
W="$(mktemp -d)"
trap 'rm -rf "$W"' EXIT
export PATH="$JDK/bin:$PATH"
mkdir -p "$W/classes" "$W/dex"
javac -encoding UTF-8 -source 8 -target 8 -bootclasspath "$AJ" -d "$W/classes" android/src/com/assetpulse/app/MainActivity.java
"$BT/d8" --lib "$AJ" --min-api 23 --output "$W/dex" $(find "$W/classes" -name '*.class')
"$BT/aapt2" compile --dir android/res -o "$W/res.zip"
"$BT/aapt2" link -o "$W/base.apk" -I "$AJ" --manifest android/AndroidManifest.xml -R "$W/res.zip" \
  --auto-add-overlay --min-sdk-version 23 --target-sdk-version 34
cp "$W/base.apk" "$W/app.apk"
(cd "$W/dex" && zip -q "$W/app.apk" classes.dex)
"$BT/zipalign" -f -p 4 "$W/app.apk" "$W/aligned.apk"
"$BT/apksigner" sign --ks android/keys/assetpulse-release.keystore \
  --ks-pass pass:assetpulse2026 --key-pass pass:assetpulse2026 \
  --out download/assetpulse-latest.apk "$W/aligned.apk"
"$BT/apksigner" verify --print-certs download/assetpulse-latest.apk | head -3
"$BT/aapt2" dump badging download/assetpulse-latest.apk | head -3
