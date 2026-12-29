#!/usr/bin/env bash
# Boş bir PostgreSQL veritabanını başlangıç şeması + bütün göçlerle kurar. Bağlantı PGHOST/PGPORT/PGUSER ile verilir.
set -euo pipefail
cd "$(dirname "$0")/../.."
DB=${TEST_DB:-pathora_test}
psql -qX -d postgres -v ON_ERROR_STOP=1 -c "drop database if exists $DB with (force)" -c "create database $DB"
export PGDATABASE=$DB PGOPTIONS='-c search_path=public,extensions -c client_min_messages=warning'
run() { # pg_cron ve pg_net testte yoktur; yerlerine shim işlevleri çalışır.
  sed -E '/create extension if not exists pg_(cron|net)/Id' "$1" | psql -qX -v ON_ERROR_STOP=1 >/dev/null 2>"$2"
}
psql -qX -v ON_ERROR_STOP=1 -f tests/stack/supabase_shim.sql
run sql/00_baslangic_semasi.sql /dev/stderr
# Sıra migration_order.txt dosyasındadır; yeni göç eklenince oraya da yazılır.
for file in sql/migrations/*.sql; do grep -qxF "$(basename "$file")" tests/stack/migration_order.txt || { echo "migration_order.txt içinde yok: $file" >&2; exit 1; }; done
while read -r file; do
  # Katalog canlıya tools/import_catalog.py ile bu göçten hemen önce aktarılmıştı.
  if [ "$file" = 20261229_catalog_extension.sql ]; then python3 tests/stack/seed_catalog.py | psql -qX -v ON_ERROR_STOP=1 >/dev/null; fi
  run "sql/migrations/$file" /dev/stderr || { echo "Göç kurulamadı: $file" >&2; exit 1; }
done < tests/stack/migration_order.txt
psql -qXAt -c "select count(*)||' tablo, '||(select count(*) from beceriler)||' beceri, '||(select count(*) from meslekler)||' meslek' from pg_tables where schemaname='public'"
