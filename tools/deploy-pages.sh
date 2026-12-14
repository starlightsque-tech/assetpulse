#!/usr/bin/env bash
# Assetpulse — publish the static app to Cloudflare Pages by direct upload.
#
# The Pages↔GitHub clone step currently fails (`clone_repo` failure), so this is
# the release path: it stages exactly what Pages should serve and uploads it.
#
#   export CLOUDFLARE_API_TOKEN=... CLOUDFLARE_ACCOUNT_ID=...
#   tools/deploy-pages.sh
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
STAGE="$(mktemp -d)"
trap 'rm -rf "$STAGE"' EXIT

: "${CLOUDFLARE_API_TOKEN:?set CLOUDFLARE_API_TOKEN}"
: "${CLOUDFLARE_ACCOUNT_ID:?set CLOUDFLARE_ACCOUNT_ID}"

tar -C "$ROOT" \
  --exclude=.git --exclude=failover-worker --exclude=tools --exclude=backups \
  --exclude=.secrets --exclude=src --exclude=work --exclude=.github \
  --exclude=cloudflare --exclude=worker --exclude=worker-patches \
  --exclude=node_modules --exclude='*.md' --exclude=.assetsignore -cf - . | tar -C "$STAGE" -xf -

cd "$STAGE"
npx --yes wrangler@3 pages deploy . --project-name "${PAGES_PROJECT:-assetpulse-app}" --branch main --commit-dirty=true
