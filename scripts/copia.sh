#!/usr/bin/env bash
# Cópia de segurança da base de dados, cifrada.
#   COPIA_URL="postgresql://…" COPIA_SEGREDO="frase longa" scripts/copia.sh [ficheiro.dump.gpg]
# Use a ligação DIRECTA do Neon (sem «-pooler»). O pg_dump tem de ser da versão do servidor ou mais recente.
set -euo pipefail
: "${COPIA_URL:?defina COPIA_URL (ligação directa à base de dados)}"
: "${COPIA_SEGREDO:?defina COPIA_SEGREDO (frase que cifra a cópia; guarde-a fora do GitHub)}"
destino=${1:-billet-$(date -u +%Y%m%d-%H%M).dump.gpg}
url=${COPIA_URL/\?schema=public&/?}
url=${url/\?schema=public/}
url=${url/&schema=public/}

temporario=$(mktemp)
trap 'rm -f "$temporario"' EXIT
pg_dump --format=custom --no-owner --no-privileges --file="$temporario" "$url"
gpg --batch --yes --quiet --pinentry-mode loopback --passphrase-fd 3 \
  --symmetric --cipher-algo AES256 --output "$destino" "$temporario" 3<<<"$COPIA_SEGREDO"
echo "Cópia criada: $destino ($(du -h "$destino" | cut -f1))"
