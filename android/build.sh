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
mkdir -p "$W/classes" "$W/dex" "$W/gen"
"$BT/aapt2" compile --dir android/res -o "$W/res.zip"
# --java writes the R class the activity needs for its resources
"$BT/aapt2" link -o "$W/base.apk" -I "$AJ" --manifest android/AndroidManifest.xml -R "$W/res.zip" \
  --java "$W/gen" --auto-add-overlay --min-sdk-version 23 --target-sdk-version 34
javac -encoding UTF-8 -source 8 -target 8 -bootclasspath "$AJ" -d "$W/classes" \
  $(find android/src "$W/gen" -name '*.java')
"$BT/d8" --lib "$AJ" --min-api 23 --output "$W/dex" $(find "$W/classes" -name '*.class')
cp "$W/base.apk" "$W/app.apk"
(cd "$W/dex" && zip -q "$W/app.apk" classes.dex)
"$BT/zipalign" -f -p 4 "$W/app.apk" "$W/aligned.apk"
"$BT/apksigner" sign --ks android/keys/assetpulse-release.keystore \
  --ks-pass pass:assetpulse2026 --key-pass pass:assetpulse2026 \
  --out download/assetpulse-latest.apk "$W/aligned.apk"
"$BT/apksigner" verify --print-certs download/assetpulse-latest.apk | head -3 || true
"$BT/aapt2" dump badging download/assetpulse-latest.apk | head -3 || true

# publish manifest the installed app polls: it only offers an update when the
# versionCode below is higher than the one baked into the running package
python3 - <<'PYEOF'
import hashlib, json, re, os, datetime
apk = 'download/assetpulse-latest.apk'
manifest = open('android/AndroidManifest.xml', encoding='utf-8').read()
code = int(re.search(r'android:versionCode="(\d+)"', manifest).group(1))
name = re.search(r'android:versionName="([^"]+)"', manifest).group(1)
raw = open(apk, 'rb').read()
out = {
    'versionCode': code,
    'versionName': name,
    'url': 'https://assetpulse-app.pages.dev/download/assetpulse-latest.apk?v=' + str(code),
    'size': len(raw),
    'sha256': hashlib.sha256(raw).hexdigest(),
    'published_at': datetime.datetime.utcnow().replace(microsecond=0).isoformat() + 'Z',
    'notes': 'Native Internal WebView for provider checkout, TRC20 default deposits, one-tap Update now installs the new build automatically.'
}
with open('download/assetpulse-version.json', 'w', encoding='utf-8') as f:
    json.dump(out, f, indent=2)
    f.write('\n')
print('wrote download/assetpulse-version.json', out['versionName'], out['versionCode'], out['size'])
PYEOF
