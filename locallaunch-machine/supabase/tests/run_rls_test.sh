#!/usr/bin/env bash
# Runs the RLS isolation test against a real, throwaway Postgres database —
# not a mock. Requires a local Postgres server (e.g. `apt install postgresql`
# or `brew install postgresql`) reachable with the given connection info.
#
# Usage: ./supabase/tests/run_rls_test.sh
# Env overrides: PGHOST, PGPORT, PGUSER (must be a superuser, e.g. postgres)
set -euo pipefail

cd "$(dirname "$0")/../.."
DB=locallaunch_rls_test_$$

echo "Creating scratch database $DB..."
psql -c "CREATE DATABASE $DB;"

cleanup() {
  echo "Dropping scratch database $DB..."
  psql -c "DROP DATABASE IF EXISTS $DB;"
}
trap cleanup EXIT

psql -d "$DB" -v ON_ERROR_STOP=1 -f supabase/tests/_stub_supabase_env.sql
psql -d "$DB" -v ON_ERROR_STOP=1 -f supabase/migrations/0001_init.sql
psql -d "$DB" -v ON_ERROR_STOP=1 -f supabase/tests/_grant_authenticated.sql
psql -d "$DB" -v ON_ERROR_STOP=1 -f supabase/tests/rls_test.sql

echo "RLS isolation test passed."
