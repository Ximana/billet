# 07 — O que fazer depois de cada actualização

Regra de ouro: **local primeiro, produção depois**. O Vercel implanta automaticamente cada `git push` para `main` (e cria uma pré-visualização para cada ramo/PR).

## Fluxo base (qualquer alteração)

```bash
git checkout -b funcionalidade/nome-curto
# ... editar ...
npm run tipos && npm run lint && npm test     # tudo verde
git add -A && git commit -m "feat: descrição curta"
git push -u origin funcionalidade/nome-curto   # abre PR → CI corre → pré-visualização no Vercel
# após revisão: merge para main → Vercel implanta em produção
```

Depois do merge: abra o site, faça a verificação de fumo (no fim deste documento) e veja Vercel → **Logs**.

## Tabela de decisão

| O que mudou | Passos extra além do fluxo base |
|---|---|
| Só código/CSS/texto/imagens em `public/` | Nenhum. O deploy é automático. |
| `prisma/schema.prisma` | **Migração** (secção A) |
| Nova/alterada variável de ambiente | Secção B |
| Dependências (`package.json`) | Commit também do `package-lock.json`; use `npm install`/`npm ci`, nunca edite o lock à mão |
| Dados iniciais/`dados-demo.ts`/semente | Secção C |
| Imagens do design | Secção D |
| Novo fornecedor de pagamentos | Doc 12 |
| Rota API nova/alterada | Actualizar doc 04 |
| Algo correu mal | Secção E (reverter) |

## A. Alterou o esquema da base de dados

1. Em local: `npm run bd:migrar -- --name descricao_curta` (cria `prisma/migrations/<data>_descricao_curta/`).
2. Reveja o `migration.sql`; corra `npm test`.
3. Faça commit **incluindo a pasta da migração**.
4. **Antes de fazer merge** (ou imediatamente a seguir, se a alteração for compatível com o código antigo), aplique em produção a partir do seu computador:
   ```bash
   DATABASE_URL="<pooled Neon>" DIRECT_URL="<directa Neon>" npx prisma migrate deploy
   ```
   (PowerShell: defina `$env:DATABASE_URL` e `$env:DIRECT_URL` como no doc 06, passo 7.)
5. Merge → deploy. Verifique.

Ordem segura:
- **Adicionar** coluna/tabela: migração **primeiro**, código depois.
- **Remover** coluna/tabela: código primeiro (deixa de a usar), migração depois.
- Faça um **backup/branch do Neon** antes de migrações destrutivas (doc 11).
- Nunca use `migrate dev` nem `migrate reset` contra produção.

## B. Variáveis de ambiente

1. Adicione ao `.env.example` (com comentário) e ao [doc 08](08-variaveis-de-ambiente.md).
2. Vercel → Project → **Settings → Environment Variables** → adicionar/alterar (ambiente Production e, se aplicável, Preview).
3. **Redeploy** (Deployments → último → ⋯ → Redeploy). As variáveis só valem em novos deploys.
4. Se for segredo (`SESSAO_SEGREDO`): mudá-lo termina todas as sessões. Mudar `CRON_SEGREDO` exige actualizar também o cron-job.org.

## C. Dados / semente

A semente é idempotente (`upsert`). Para correr contra produção use o mesmo método do doc 06 (passo 7). **Atenção:** a semente repõe as contas demo e os eventos demo; não a use para "limpar" dados reais.

## D. Imagens do design

- Imagens do site: substitua em `public/imagens/` (mesmo nome/formato) → commit → push.
- Imagens de eventos criados por utilizadores vivem no Cloudinary (não no repositório).
- Depois de trocar uma imagem, force actualização do cache do browser (Ctrl+F5); o Next serve imagens optimizadas com cache.
- Imagens antigas em disco → `npm run imagens:migrar` (precisa do `.env` com Cloudinary).

## E. Reverter (rollback)

**Código:** Vercel → Deployments → escolha o último deploy bom → ⋯ → **Promote to Production** (instantâneo, sem rebuild). Depois corrija no Git (`git revert <commit>`) e envie.

**Base de dados:** o Vercel não reverte migrações. Opções:
1. Se a migração era só aditiva, o código antigo continua a funcionar: apenas reverta o código.
2. Caso contrário, restaure o Neon a um ponto no tempo (Neon → Branches/Restore) ou crie uma migração correctiva. Nunca apague linhas em `_prisma_migrations` à mão.

## F. Verificação de fumo (2 minutos após cada deploy)

1. `/` carrega com imagens e destaques.
2. `/evento/<id>` abre; `/categorias`, `/sobre`, `/vender` abrem.
3. Entrar/sair funciona.
4. (Se mexeu em compra) comprar um ingresso simulado até ao QR.
5. cron-job.org: última execução 200.
6. Vercel → Logs: sem 500.

## G. Primeira vez que um colega actualiza o projecto local

```bash
git pull
npm install            # novas dependências
npx prisma generate    # (já corre no postinstall)
npm run bd:migrar      # aplica migrações novas em local
```

## H. Caso concreto: actualização 0.7.0 (sessões, ingressos flexíveis, relatórios)

Esta versão **altera o esquema** (nova tabela `SessaoEvento`, novas colunas em `TipoIngresso`). A migração é *aditiva* e preenche as sessões dos eventos que já existem, por isso a ordem segura é **migração primeiro, código depois**:

1. Substitua os ficheiros do projecto pelos do ZIP (não apague o seu `.env`).
2. Em local: `npm install` → `npm run bd:migrar` (aplica `20261208120000_sessoes_e_tipos_flexiveis`) → `npm run tipos && npm run lint && npm test`.
3. Neon (produção), a partir do seu computador:
   ```bash
   DATABASE_URL="<pooled>" DIRECT_URL="<directa>" npx prisma migrate deploy
   ```
4. `git add -A && git commit -m "feat: sessões, ingressos flexíveis e relatórios PDF/Excel" && git push` → o Vercel implanta.
5. Verificação de fumo (secção F) + criar um evento com 2 sessões e gerar os relatórios PDF e Excel.

Não há variáveis de ambiente novas nem dependências novas.
