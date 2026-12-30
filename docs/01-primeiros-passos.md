# 01 — Primeiros passos

## Requisitos

- Node.js **22** (ou 20.11+) e npm
- Docker (para PostgreSQL e Mailpit locais)
- Git

## Arranque em 6 comandos

```bash
git clone <URL-DO-REPOSITORIO> billet && cd billet
cp .env.example .env            # ajuste SESSAO_SEGREDO (≥ 32 caracteres)
docker compose up -d            # PostgreSQL (5432), PostgreSQL de testes (5433), Mailpit (1025/8025)
npm install                     # corre "prisma generate" automaticamente
npm run bd:migrar               # cria as tabelas (prisma migrate dev)
npm run bd:semente              # categorias, eventos demo e contas
npm run dev                     # http://localhost:3000
```

Emails enviados em desenvolvimento aparecem no Mailpit: http://localhost:8025.

## Contas criadas pela semente

A palavra-passe é a que definir em `SEMENTE_PALAVRA_PASSE` no `.env` (obrigatória, mínimo 8 caracteres). A semente de demonstração só corre em bases de dados locais. Veja os emails em `prisma/dados-demo.ts` / `prisma/semente.ts`. Há uma conta **ADMIN**, organizadores e compradores.

## Scripts (`package.json`)

| Script | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | `prisma generate` + `next build` (é o que o Vercel corre) |
| `npm run start` | Servidor de produção local (depois de `build`) |
| `npm run tipos` | Verificação TypeScript (`tsc --noEmit`) — **o Vercel falha se isto falhar** |
| `npm run lint` | ESLint (`next lint`) |
| `npm test` | Todos os testes (unitários + integração) |
| `npm run test:unitarios` / `test:integracao` / `test:observar` | Partes dos testes / modo watch |
| `npm run bd:migrar` | `prisma migrate dev` — cria/aplica migrações **em local** |
| `npm run bd:implantar` | `prisma migrate deploy` — aplica migrações já criadas (produção/CI) |
| `npm run bd:semente` | Povoa a BD (idempotente: usa `upsert`) |
| `npm run bd:estudio` | Prisma Studio (explorar dados) |
| `npm run imagens:migrar` | Envia imagens antigas em disco para o Cloudinary |

## Antes de abrir um PR

```bash
npm run tipos && npm run lint && npm test
```

## Problemas comuns no arranque

| Sintoma | Causa / solução |
|---|---|
| `Environment variable not found: DIRECT_URL` | Falta `DIRECT_URL` no `.env`. Copie do `.env.example` (em local é igual à `DATABASE_URL`). |
| `P1001 Can't reach database` | `docker compose up -d` não foi corrido, ou a porta 5432 está ocupada. |
| Testes de integração são saltados | `DATABASE_URL_TESTE` em falta ou o seu nome não contém "teste". |
| Upload de imagem recusado | Sem Cloudinary em produção é recusado de propósito. Em local use `ARMAZENAMENTO_DIR`. |
| `SESSAO_SEGREDO` inválido | Tem de ter ≥ 32 caracteres: `openssl rand -base64 48`. |
