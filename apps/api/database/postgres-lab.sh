#!/usr/bin/env bash
# Only "verify" reads the original server, using pg_dump and SELECT in read-only mode.
set -euo pipefail
cd "$(dirname "$0")/.."
case "${1:-}" in
  verify) export DB_NAME=caseflow_orm_lab ;;
  test|e2e) export DB_NAME=caseflow_orm_test ;;
  *) echo 'Expected test, e2e or verify' >&2; exit 2 ;;
esac

export NODE_ENV=test DB_HOST=127.0.0.1 DB_SSL=false
export OBSERVE_APP_KEY='' OBSERVE_APP_SECRET=''
DB_USERNAME="lab_$(openssl rand -hex 8)"
DB_PASSWORD="$(openssl rand -hex 24)"
export DB_USERNAME DB_PASSWORD
export POSTGRES_USER="$DB_USERNAME" POSTGRES_PASSWORD="$DB_PASSWORD" POSTGRES_DB="$DB_NAME"
work="$(mktemp -d)"
lab=''
cleanup() {
  if [[ -n "$lab" ]]; then docker stop --timeout 3 "$lab" >/dev/null; fi
  rm -f "$work"/{baseline,original}.sql
  rmdir "$work"
}
trap cleanup EXIT
lab="$(docker run --detach --rm --tmpfs /var/lib/postgresql/data \
  -e POSTGRES_USER -e POSTGRES_PASSWORD -e POSTGRES_DB \
  -p 127.0.0.1::5432 postgres:17-alpine)"
DB_PORT="$(docker port "$lab" 5432/tcp | awk -F: '{print $NF}')"
export DB_PORT
# Wait for TCP, which is closed during the image's first-run initialization.
for attempt in {1..60}; do
  if docker exec "$lab" pg_isready -q -h 127.0.0.1 -U "$DB_USERNAME" -d "$DB_NAME"; then break; fi
  sleep 0.5
done
docker exec "$lab" pg_isready -h 127.0.0.1 -U "$DB_USERNAME" -d "$DB_NAME"

if [[ "$1" == verify ]]; then
  pnpm run migration:show:prod
  pnpm run migration:run:prod
  pnpm run migration:generate:prod "$work/Drift" --check
  node dist/database/probe.js
  # pg_dump sets a new psql restriction token on each run. Ignore only that
  # token and the version comments, retaining defaults, indexes and constraints.
  dump_schema() {
    local container="$1" user="$2" database="$3"
    shift 3
    docker exec -e PGOPTIONS='-c default_transaction_read_only=on' "$container" \
      pg_dump --schema-only --schema=public --no-owner --no-privileges \
      --lock-wait-timeout=5s -U "$user" -d "$database" "$@" |
      sed -E '/^\\(un)?restrict /d; /^-- Dumped (from database|by pg_dump) version /d'
  }
  dump_schema "$lab" "$DB_USERNAME" "$DB_NAME" \
    --exclude-table=public.caseflow_migrations \
    --exclude-table=public.caseflow_migrations_id_seq > "$work/baseline.sql"
  dump_schema caseflow-postgres caseflow_user caseflow > "$work/original.sql"
  diff -u "$work/original.sql" "$work/baseline.sql"
  echo 'Public schema matches. Reference data must be assessed separately.'
  for server in "$lab" caseflow-postgres; do
    user="$DB_USERNAME"; database="$DB_NAME"
    if [[ "$server" == caseflow-postgres ]]; then user=caseflow_user; database=caseflow; fi
    docker exec -e PGOPTIONS='-c default_transaction_read_only=on' "$server" \
      psql -X -v ON_ERROR_STOP=1 -U "$user" -d "$database" -c \
      'SELECT current_database(), (SELECT count(*) FROM public.roles) AS roles,
        (SELECT count(*) FROM public.permissions) AS permissions,
        (SELECT count(*) FROM public.role_permissions WHERE revoked_at IS NULL) AS active_grants'
  done
else
  pnpm run migration:run
  if [[ "$1" == test ]]; then
    pnpm run migration:show
    pnpm run migration:generate "$work/Drift" --check
    pnpm run db:probe
    docker exec "$lab" createdb -U "$DB_USERNAME" caseflow_migrations_test
    node_modules/.bin/vitest run --config vitest.config.integration.ts
  else
    node_modules/.bin/vitest run --config vitest.config.e2e.ts
  fi
fi
