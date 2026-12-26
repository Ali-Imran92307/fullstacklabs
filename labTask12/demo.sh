#!/bin/sh
set -eu

# Standalone demo uses a private Unix socket and a fresh, disposable catalog.
# A configured DB_HOST always uses the external database instead.
if [ -z "${DB_HOST:-}" ] && [ -z "${DATABASE_URL:-}" ]; then
  export PATH="/usr/lib/postgresql/15/bin:$PATH"
  export DB_HOST="$(mktemp -d)" DB_USER=node DB_NAME=postgres
  initdb -D "$DB_HOST/data" --locale=C -E UTF8 --auth-local=trust --auth-host=reject
  pg_ctl -D "$DB_HOST/data" -o "-k $DB_HOST -c listen_addresses='' -c shared_buffers=16MB -c max_connections=25" -w start
fi
exec node dist/main.js
