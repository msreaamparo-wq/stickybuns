#!/usr/bin/env bash
# Runs every Stickybuns migration, then the database security tests, on a throwaway PostgreSQL.
# No production database or credential is involved.
#
#   scripts/db-test.sh                       # starts a temporary local PostgreSQL (needs initdb/pg_ctl)
#   DATABASE_URL=postgres://... scripts/db-test.sh   # uses an empty database you provide (CI service)
#
# Each test file is one DO block that ends by raising "SB_TEST_RESULTS passed=N failed=M | ...",
# which also rolls back everything the test created.
set -euo pipefail
cd "$(dirname "$0")/.."

PSQL_OPTS=(-v ON_ERROR_STOP=1 -X -q)
export PGOPTIONS="-c client_min_messages=warning"
cleanup() { :; }
if [[ -z "${DATABASE_URL:-}" ]]; then
  PG_BIN="${PG_BIN:-$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1)}"
  export PATH="$PG_BIN:$PATH"
  TMP="$(mktemp -d)"
  PORT="${PGPORT_TEST:-55432}"
  # PostgreSQL refuses to run as root; in a root container run the server as the postgres user.
  AS=()
  if [[ "$(id -u)" == "0" ]]; then chown postgres "$TMP"; AS=(runuser -u postgres --); fi
  "${AS[@]}" "$PG_BIN/initdb" -D "$TMP/data" -U postgres --auth=trust -E UTF8 >/dev/null
  "${AS[@]}" "$PG_BIN/pg_ctl" -D "$TMP/data" -o "-p $PORT -k $TMP -c listen_addresses=''" -l "$TMP/log" -w start >/dev/null
  cleanup() { "${AS[@]}" "$PG_BIN/pg_ctl" -D "$TMP/data" -m immediate stop >/dev/null 2>&1 || true; rm -rf "$TMP"; }
  trap cleanup EXIT
  createdb -h "$TMP" -p "$PORT" -U postgres sbtest
  DATABASE_URL="postgresql://postgres@/sbtest?host=$TMP&port=$PORT"
fi

echo "Applying Supabase shim and migrations"
psql "$DATABASE_URL" "${PSQL_OPTS[@]}" -f supabase/tests/shim/supabase-shim.sql
for f in supabase/migrations/*.sql; do
  psql "$DATABASE_URL" "${PSQL_OPTS[@]}" -f "$f" >/dev/null || { echo "Migration failed: $f"; exit 1; }
done

status=0
for t in supabase/tests/*_test.sql; do
  out="$(psql "$DATABASE_URL" -X -q -f "$t" 2>&1 || true)"
  line="$(grep -o 'SB_TEST_RESULTS.*' <<<"$out" | head -1)"
  if [[ -z "$line" ]]; then
    echo "FAIL $t: no result line"; echo "$out" | tail -5; status=1; continue
  fi
  echo "$(basename "$t"): ${line#SB_TEST_RESULTS }"
  [[ "$line" == *"failed=0 "* ]] || status=1
done
exit $status
