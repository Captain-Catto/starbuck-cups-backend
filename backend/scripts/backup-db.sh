#!/usr/bin/env bash
# Daily PostgreSQL backup: gzip'd pg_dump into BACKUP_DIR, keeping the newest KEEP files.
#
#   scripts/backup-db.sh            run once
#   crontab: 0 3 * * * /root/starbuck-cups-backend/backend/scripts/backup-db.sh >> /root/backups/backup.log 2>&1
#
# Restore a dump:  gunzip -c FILE.sql.gz | docker exec -i starbucks-postgres psql -U starbuck -d starbucks_shop
set -euo pipefail

POSTGRES_CONTAINER="${POSTGRES_CONTAINER:-starbucks-postgres}"
DB_USER="${DB_USER:-starbuck}"
DB_NAME="${DB_NAME:-starbucks_shop}"
BACKUP_DIR="${BACKUP_DIR:-/root/backups/daily}"
KEEP="${KEEP:-14}"

mkdir -p "$BACKUP_DIR"
file="$BACKUP_DIR/${DB_NAME}-$(date +%Y%m%d-%H%M%S).sql.gz"
tmp="$file.partial"

# Write to a temporary name so a failed dump never looks like a good backup
docker exec "$POSTGRES_CONTAINER" pg_dump -U "$DB_USER" -d "$DB_NAME" | gzip > "$tmp"

# An empty or truncated dump is worse than none: fail loudly
if ! gzip -t "$tmp" || [ "$(gzip -dc "$tmp" | wc -c)" -lt 1024 ]; then
  rm -f "$tmp"
  echo "$(date -Is) backup failed: dump is empty or corrupt" >&2
  exit 1
fi
mv "$tmp" "$file"
echo "$(date -Is) backup ok: $file ($(du -h "$file" | cut -f1))"

# Keep only the newest $KEEP backups
ls -1t "$BACKUP_DIR"/${DB_NAME}-*.sql.gz 2>/dev/null | tail -n +"$((KEEP + 1))" | xargs -r rm -f
