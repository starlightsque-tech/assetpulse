#!/usr/bin/env bash
# usage: work/q.sh "<sql>" [db]
set -euo pipefail
cd "$(dirname "$0")/.."
export CLOUDFLARE_API_TOKEN="${ASSETPULSE_CLOUD:-$CLOUDFLARE}"
export CLOUDFLARE_ACCOUNT_ID=e9df2ba58c4555fd121c9175630770ad
DB="${2:-assetpulse_database}"
npx --yes wrangler@3 d1 execute "$DB" --remote --json --command "$1" 2>/dev/null | python3 -c 'import sys,json;d=json.load(sys.stdin);print(json.dumps(d[0]["results"],indent=1))'
