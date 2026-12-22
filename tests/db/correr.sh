#!/bin/bash
# Prueba el esquema contra un Postgres local que imita a Supabase (auth.uid, roles, storage).
# Uso: bash tests/db/correr.sh   (necesita PostgreSQL 16 instalado; corre como root)
set -e
D=/var/tmp/cubo-pg-test; PG=/usr/lib/postgresql/16/bin; R=$(cd "$(dirname "$0")/../.." && pwd)
rm -rf $D; mkdir -p $D; cp $R/supabase/migrations/*.sql $R/tests/db/*.sql $D/; chown -R postgres $D
as_pg() { su postgres -s /bin/bash -c "$1"; }
as_pg "$PG/initdb -D $D/data -A trust -U postgres >/dev/null && $PG/pg_ctl -D $D/data -o '-p 5498 -k $D' -l $D/log start >/dev/null"; sleep 2
P="psql -h $D -p 5498 -U postgres -q"
as_pg "$P -c 'create database cubo'"
for f in supabase-stub $(cd $R/supabase/migrations && ls *.sql | sed "s/.sql$//"); do as_pg "$P -v ON_ERROR_STOP=1 -d cubo -f $D/$f.sql" 2>&1 | grep -v -e NOTICE -e wal_level -e HINT || true; done
as_pg "$P -d cubo -tA -f $D/escenarios.sql" 2>&1 | grep -v -e '^$' -e CONTEXT | sed 's/^psql:[^ ]* //'
bash $R/tests/db/carreras.sh "-h $D -p 5498 -U postgres -d cubo" || M=1
as_pg "$PG/pg_ctl -D $D/data stop >/dev/null"
exit ${M:-0}
