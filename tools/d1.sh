#!/usr/bin/env bash
# Assetpulse — D1 backup / restore / verification.
#
#   tools/d1.sh backup            export both databases to ./backups/<ts>/
#   tools/d1.sh verify            row counts for the core tables
#   tools/d1.sh restore <file>    apply a dump (asks for confirmation, backs up first)
#   tools/d1.sh quota             show today's D1 usage if the API token allows it
#
# Requires Cloudflare credentials:
#   export CLOUDFLARE_API_TOKEN=...        # D1:Edit, Account:Read
#   export CLOUDFLARE_ACCOUNT_ID=...
# and the databases must exist in wrangler.toml (add [d1_databases] there).
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DB_MAIN="${DB_MAIN:-assetpulse_database}"
DB_BOOK="${DB_BOOK:-assetpulse_book}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
OUT="$ROOT/backups/$STAMP"
WRANGLER="${WRANGLER:-npx --yes wrangler@latest}"

need_creds() {
  : "${CLOUDFLARE_API_TOKEN:?set CLOUDFLARE_API_TOKEN}"
  : "${CLOUDFLARE_ACCOUNT_ID:?set CLOUDFLARE_ACCOUNT_ID}"
}

case "${1:-help}" in
  backup)
    need_creds
    mkdir -p "$OUT"
    for db in "$DB_MAIN" "$DB_BOOK"; do
      echo "→ exporting $db"
      $WRANGLER d1 export "$db" --remote --output "$OUT/$db.sql"
      echo "  $(wc -c < "$OUT/$db.sql") bytes"
    done
    echo "Backup written to $OUT"
    ;;

  verify)
    need_creds
    for db in "$DB_MAIN" "$DB_BOOK"; do
      echo "== $db"
      $WRANGLER d1 execute "$db" --remote --command \
        "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name;" 
    done
    echo
    echo "Row counts (main):"
    $WRANGLER d1 execute "$DB_MAIN" --remote --command \
      "SELECT 'users' t, COUNT(*) n FROM users
       UNION ALL SELECT 'plans', COUNT(*) FROM plans
       UNION ALL SELECT 'investments', COUNT(*) FROM investments
       UNION ALL SELECT 'transactions', COUNT(*) FROM transactions
       UNION ALL SELECT 'sessions', COUNT(*) FROM sessions;"
    ;;

  restore)
    need_creds
    FILE="${2:-}"
    [ -n "$FILE" ] && [ -f "$FILE" ] || { echo "usage: tools/d1.sh restore <dump.sql>"; exit 2; }
    echo "This will apply $FILE to $DB_MAIN (remote)."
    echo "A fresh backup is taken first; existing rows are NOT deleted by the dump."
    read -r -p "Type the database name to continue: " confirm
    [ "$confirm" = "$DB_MAIN" ] || { echo "aborted"; exit 1; }
    "$0" backup
    $WRANGLER d1 execute "$DB_MAIN" --remote --file "$FILE"
    echo "Restore applied. Run: tools/d1.sh verify"
    ;;

  quota)
    need_creds
    curl -sS -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" \
      "https://api.cloudflare.com/client/v4/accounts/$CLOUDFLARE_ACCOUNT_ID/d1/database" \
      | head -c 4000
    echo
    ;;

  *)
    sed -n '2,16p' "$0"
    ;;
esac
