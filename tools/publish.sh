#!/usr/bin/env bash
# Publish Assetpulse to Cloudflare Pages.
# ALWAYS use this script — it stamps version.json with the commit that is being
# published, so Admin → Site version and every AI builder sees the truth.
#
#   export CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=...
#   tools/publish.sh
set -euo pipefail
cd "$(dirname "$0")/.."

: "${CLOUDFLARE_API_TOKEN:?set CLOUDFLARE_API_TOKEN}"
: "${CLOUDFLARE_ACCOUNT_ID:?set CLOUDFLARE_ACCOUNT_ID}"

node tools/stamp-version.mjs
node tools/build-site-archive.mjs
npx --yes wrangler@3 pages deploy . --project-name "${PAGES_PROJECT:-assetpulse-app}" --branch main --commit-dirty=true

echo
echo "Published. version.json:"
cat version.json
