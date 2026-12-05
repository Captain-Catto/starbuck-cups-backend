#!/usr/bin/env bash
# Runs sequelize-cli against the production database from the host.
#
#   scripts/migrate.sh status   show which migrations are applied
#   scripts/migrate.sh up       apply pending migrations
#   scripts/migrate.sh down     undo the last migration
#
# The connection settings come from the running backend container, so there is no second copy of
# the credentials to keep in sync (the host .env points at a different database user).
set -euo pipefail

cd "$(dirname "$0")/.."

CONTAINER="${BACKEND_CONTAINER:-starbucks-backend}"
action="${1:-status}"

case "$action" in
  status) command="db:migrate:status" ;;
  up) command="db:migrate" ;;
  down) command="db:migrate:undo" ;;
  *) echo "usage: $0 [status|up|down]" >&2; exit 1 ;;
esac

if ! docker inspect "$CONTAINER" >/dev/null 2>&1; then
  echo "Container $CONTAINER is not running; cannot read the database settings." >&2
  exit 1
fi

# Inside compose the database host is "postgres"; from the host it is published on 127.0.0.1
database_url="$(docker exec "$CONTAINER" printenv DATABASE_URL | sed 's#@postgres:#@127.0.0.1:#')"
db_schema="$(docker exec "$CONTAINER" printenv DB_SCHEMA || true)"

DATABASE_URL="$database_url" DB_SCHEMA="$db_schema" NODE_ENV=production \
  npx sequelize-cli "$command" --env production
