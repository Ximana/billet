#!/usr/bin/env bash
# Repõe uma cópia numa base de dados VAZIA (nunca por cima da de produção).
#   REPOR_URL="postgresql://…/base_vazia" COPIA_SEGREDO="…" scripts/repor.sh ficheiro.dump.gpg
set -euo pipefail
: "${REPOR_URL:?defina REPOR_URL (base de dados vazia de destino)}"
: "${COPIA_SEGREDO:?defina COPIA_SEGREDO}"
ficheiro=${1:?indique o ficheiro .dump.gpg}
url=${REPOR_URL/\?schema=public&/?}
url=${url/\?schema=public/}
url=${url/&schema=public/}

tabelas=$(psql "$url" -tAc "select count(*) from information_schema.tables where table_schema='public'")
if [ "$tabelas" != "0" ]; then
  echo "A base de destino já tem $tabelas tabelas. Por segurança, só se repõe numa base vazia." >&2
  exit 1
fi
temporario=$(mktemp)
trap 'rm -f "$temporario"' EXIT
gpg --batch --yes --quiet --pinentry-mode loopback --passphrase-fd 3 --decrypt --output "$temporario" "$ficheiro" 3<<<"$COPIA_SEGREDO"
pg_restore --no-owner --no-privileges --exit-on-error --single-transaction --schema=public --dbname="$url" "$temporario"
psql "$url" -tAc 'select (select count(*) from "Utilizador") || $$ contas, $$ || (select count(*) from "Evento") || $$ eventos, $$ || (select count(*) from "Pedido") || $$ pedidos, $$ || (select count(*) from "Ingresso") || $$ ingressos$$'
