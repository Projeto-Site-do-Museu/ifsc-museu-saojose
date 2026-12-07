#!/bin/sh
set -eu
cd "$(dirname "$0")"
test -s acervo/catalogo.json || { echo "Falta a pasta acervo do pacote completo." >&2; exit 1; }
if [ ! -f .env.entrega ]; then
    umask 077
    hex() { od -An -N32 -tx1 /dev/urandom | tr -d ' \n'; }
    printf 'MYSQL_APP_PASSWORD=%s\nJWT_SECRET=%s\n' "$(hex)" "$(hex)" > .env.entrega
fi
compose() {
    if [ -d estado-local ]; then
        test -s estado-local/banco.sql && test -s estado-local/uploads.tar || return 1
        docker compose --env-file .env.entrega -f compose.entrega.yml -f compose.estado.yml "$@"
    else
        docker compose --env-file .env.entrega -f compose.entrega.yml "$@"
    fi
}
if [ -f imagens-docker.tar ]; then export MUSEU_MYSQL_IMAGE=museu-mysql-apresentacao:2026.2; docker load -i imagens-docker.tar; else compose build app; fi
compose up -d --no-build app
compose up -d --wait --no-deps app
echo 'Museu pronto: http://localhost:3100'

