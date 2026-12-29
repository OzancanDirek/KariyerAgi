#!/usr/bin/env bash
# Yerel test ortamını kurar: PostgreSQL + PostgREST + sahte dış servisler + API + web.
# Gerekenler: çalışan bir PostgreSQL (PGHOST/PGPORT/PGUSER), postgrest, node, dotnet, openssl, python3.
set -euo pipefail
cd "$(dirname "$0")/../.."; ROOT=$PWD
export STACK_DIR=${STACK_DIR:-/tmp/pathora-stack} TEST_DB=${TEST_DB:-pathora_test} TEST_JWT_SECRET=yalnizca-yerel-test-icin-uzun-bir-anahtar-0001
API_PORT=${API_PORT:-5088}; WEB_PORT=${WEB_PORT:-4173}
bash tests/stack/down.sh; rm -rf "$STACK_DIR"; mkdir -p "$STACK_DIR/quiz"
bash tests/stack/setup-db.sh
PGOPTIONS="-c client_min_messages=error" psql -qX -d postgres -c "do \$\$ begin if not exists (select 1 from pg_roles where rolname='authenticator') then create role authenticator login noinherit password 'yerel'; end if; end \$\$; grant anon, authenticated, service_role to authenticator; alter role authenticator password 'yerel'"
cd "$STACK_DIR"
openssl req -x509 -newkey rsa:2048 -nodes -days 30 -subj "/CN=Pathora test CA" -keyout ca.key -out ca.crt -addext "basicConstraints=critical,CA:TRUE" -addext "keyUsage=critical,keyCertSign,cRLSign" 2>/dev/null
openssl req -newkey rsa:2048 -nodes -subj "/CN=localhost" -keyout server.key -out server.csr 2>/dev/null
openssl x509 -req -in server.csr -CA ca.crt -CAkey ca.key -days 30 -out server.crt -extfile <(echo "subjectAltName=DNS:localhost,DNS:generativelanguage.googleapis.com,DNS:www.arbeitnow.com,DNS:supabase.test") 2>/dev/null
cd "$ROOT"
start() { local name=$1; shift; setsid "$@" >"$STACK_DIR/$name.log" 2>&1 & echo $! >"$STACK_DIR/$name.pid"; }
wait_for() { for _ in $(seq 60); do curl -skf --noproxy '*' -o /dev/null "$1" && return; sleep 0.5; done; echo "Açılmadı: $1" >&2; tail -20 "$STACK_DIR"/*.log >&2; exit 1; }
start postgrest env PGRST_DB_URI="postgres://authenticator:yerel@/$TEST_DB?host=${PGHOST:-localhost}&port=${PGPORT:-5432}" PGRST_DB_SCHEMAS=public PGRST_DB_ANON_ROLE=anon PGRST_DB_EXTRA_SEARCH_PATH=public,extensions PGRST_JWT_SECRET=$TEST_JWT_SECRET PGRST_SERVER_HOST=127.0.0.1 PGRST_SERVER_PORT=5997 PGRST_DB_CONFIG=false "${POSTGREST:-postgrest}"
wait_for http://127.0.0.1:5997/roller
start gateway node tests/stack/gateway.mjs
wait_for "https://localhost:5999/rest/v1/roller"
[ -n "${API_DLL:-}" ] || { dotnet build apps/api --nologo -v q >/dev/null; API_DLL=$ROOT/apps/api/bin/Debug/net8.0/CareerPath.Api.dll; }
start api env -u http_proxy -u HTTP_PROXY -u https_proxy -u no_proxy -u NO_PROXY HTTPS_PROXY=http://127.0.0.1:5998 SSL_CERT_FILE="$STACK_DIR/ca.crt" CAREERPATH_QUIZ_DIR="$STACK_DIR/quiz" Web__Origin="http://localhost:$WEB_PORT" \
  Supabase__Url=https://localhost:5999 Supabase__PublishableKey=yerel Supabase__SecretKey=sb_secret_yerel Gemini__ApiKey=yerel ASPNETCORE_ENVIRONMENT=Production dotnet "$API_DLL" --urls "http://127.0.0.1:$API_PORT" --contentRoot "$ROOT/apps/api"
wait_for "http://127.0.0.1:$API_PORT/api/health"
if [ "${WEB:-1}" = 1 ]; then
  start web node tests/stack/web.mjs
  wait_for "http://127.0.0.1:$WEB_PORT/"
fi
echo "Hazır: web http://localhost:$WEB_PORT, API http://localhost:$API_PORT"
