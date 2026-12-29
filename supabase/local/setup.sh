#!/usr/bin/env bash
# Builds a throwaway local copy of the database from the migrations, for developing and testing the API.
# Usage: PGHOST=/tmp PGPORT=5544 PGUSER=postgres supabase/local/setup.sh [database]
# Refuses anything that isn't a local socket or localhost.
set -euo pipefail
cd "$(dirname "$0")/../.."
db="${1:-cs_local}"
case "${PGHOST:-/tmp}" in /*|localhost|127.0.0.1) ;; *) echo "Local databases only."; exit 1;; esac
export PGOPTIONS='-c client_min_messages=error'
psql -qd postgres -c "drop database if exists $db with (force)" -c "create database $db"
psql -qd "$db" -v ON_ERROR_STOP=1 -f supabase/local/shim.sql
for f in $(ls supabase/migrations/*.sql | LC_ALL=C sort); do
  if [[ $f == *001_initial_schema.sql ]]; then
    # The live database had its user and academy ids changed to text by hand (Clerk ids). Start that way here.
    sed -E 's/uuid( +NOT NULL)?( +REFERENCES public\.(profiles|companies))/text\1\2/; s/^( +company_id +)uuid,/\1text,/; s/uuid PRIMARY KEY REFERENCES auth\.users\(id\) ON DELETE CASCADE/text PRIMARY KEY/; /CREATE TABLE.*companies/,/\);/ s/^( +id +)uuid PRIMARY KEY DEFAULT gen_random_uuid\(\)/\1text PRIMARY KEY DEFAULT gen_random_uuid()::text/' "$f" | psql -qd "$db" 2>&1 >/dev/null | grep ERROR | sed "s|^|$(basename "$f"): |" || true
    # Early content migrations belong to this author.
    psql -qd "$db" -c "insert into profiles(id,full_name,role) values('user_3D8zG2D3z98MlEtAJ3Of9zhLn3s','Platform owner','super_admin') on conflict do nothing"
  else
    sed -E 's/uuid( +NOT NULL)?( +REFERENCES (public\.)?(profiles|companies))/text\1\2/I' "$f" | psql -qd "$db" 2>&1 >/dev/null | grep ERROR | sed "s|^|$(basename "$f"): |" || true
  fi
done
psql -Atd "$db" -c "select count(*)||' tables' from pg_tables where schemaname='public'"
