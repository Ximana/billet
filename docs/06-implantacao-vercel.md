# 06 — Implantação no Vercel (passo a passo)

> **Venda real de ingressos:** o plano Hobby do Vercel só permite uso pessoal ou não comercial. Antes de vender, leia `21-fase-6.md`.

Stack 100 % gratuita: **GitHub → Vercel (Hobby)**, **Neon** (PostgreSQL), **Cloudinary** (imagens), **Brevo** (emails), **cron-job.org** (tarefas por minuto).

> Para actualizações depois do primeiro deploy, veja o [doc 07](07-fluxo-de-actualizacao.md).

## 0. Pré-requisitos

- Contas em: GitHub, Vercel, Neon, Cloudinary, Brevo, cron-job.org.
- Projecto a passar em local: `npm run tipos && npm run lint && npm test && npm run build`.

> **O Vercel falha o build se `npm run tipos` falhar.** Corrija sempre localmente primeiro.

## 1. Código no GitHub

```bash
git init && git add . && git commit -m "Billet: versão inicial"
git branch -M main
git remote add origin https://github.com/<utilizador>/billet.git
git push -u origin main
```

Confirme que `.env` **não** foi enviado (`.gitignore` deve conter `.env`).

## 2. Base de dados no Neon

1. neon.tech → **Create project** (região mais próxima: Europa, ex. Frankfurt).
2. No painel **Connection Details**, copie duas URLs:
   - **Pooled connection** (host com `-pooler`) → será `DATABASE_URL`.
   - **Direct connection** (sem `-pooler`) → será `DIRECT_URL`.
3. Acrescente `&connection_limit=5` ao fim da `DATABASE_URL` se quiser limitar ligações (opcional).
   Exemplo: `postgresql://user:pass@ep-xxx-pooler.eu-central-1.aws.neon.tech/neondb?sslmode=require`

## 3. Cloudinary

1. cloudinary.com → painel → copie **Cloud name**, **API Key**, **API Secret**.
2. Use as três variáveis separadas (equivalem a `CLOUDINARY_URL`, que é opcional):
   `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.
3. `CLOUDINARY_PASTA=billet/eventos` (opcional).

## 4. Email (Brevo SMTP)

1. brevo.com → **SMTP & API → SMTP**: copie o login e gere uma **SMTP key**.
2. **Senders**: verifique o endereço/domínio remetente (sem isto os emails são rejeitados).
3. Valores: `SMTP_HOST=smtp-relay.brevo.com`, `SMTP_PORTA=587`, `SMTP_SEGURO=false`, `SMTP_UTILIZADOR=<login>`, `SMTP_PALAVRA_PASSE=<smtp key>`, `EMAIL_REMETENTE="Billet <endereco-verificado@teudominio>"`.

## 5. Segredos

Gere três valores aleatórios (um por variável):

```bash
openssl rand -base64 48   # SESSAO_SEGREDO
openssl rand -base64 32   # CRON_SEGREDO
openssl rand -base64 32   # PAGAMENTOS_SEGREDO_WEBHOOK
```

## 6. Importar no Vercel

1. vercel.com → **Add New → Project** → escolha o repositório.
2. Framework: **Next.js** (detectado). **Build command:** deixe o padrão (`npm run build` já corre `prisma generate`).
3. **Environment Variables** (Production, e Preview se quiser): ver tabela completa no [doc 08](08-variaveis-de-ambiente.md). Mínimo:

| Variável | Valor |
|---|---|
| `DATABASE_URL` | URL pooled do Neon |
| `DIRECT_URL` | URL directa do Neon |
| `SESSAO_SEGREDO` | gerado no passo 5 |
| `APP_URL` | `https://<o-teu-projecto>.vercel.app` (ou o domínio próprio) |
| `PAGAMENTOS_FORNECEDOR` | `simulado` |
| `PERMITIR_PAGAMENTOS_SIMULADOS` | `true` (enquanto não houver EMIS; ver doc 12) |
| `PAGAMENTOS_SEGREDO_WEBHOOK` | gerado |
| `CRON_SEGREDO` | gerado |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | do Cloudinary |
| `SMTP_HOST`, `SMTP_PORTA`, `SMTP_SEGURO`, `SMTP_UTILIZADOR`, `SMTP_PALAVRA_PASSE`, `EMAIL_REMETENTE` | do Brevo |
| `SEMENTE_PALAVRA_PASSE` | palavra-passe das contas demo |

4. Clique **Deploy**. (O primeiro deploy pode funcionar mesmo sem tabelas, mas a app só responde bem depois do passo 7.)

## 7. Criar as tabelas e dados (uma vez, a partir do seu computador)

Aponte temporariamente para o Neon **sem alterar o seu `.env` local**:

```bash
# Linux/macOS
DATABASE_URL="<pooled>" DIRECT_URL="<directa>" npx prisma migrate deploy
DATABASE_URL="<pooled>" DIRECT_URL="<directa>" npx prisma db seed
```

```powershell
# Windows PowerShell
$env:DATABASE_URL="<pooled>"; $env:DIRECT_URL="<directa>"
npx prisma migrate deploy
npx prisma db seed
Remove-Item Env:DATABASE_URL, Env:DIRECT_URL
```

`migrate deploy` aplica as migrações existentes; **nunca** use `migrate dev` ou `migrate reset` contra o Neon de produção.

Se não quiser as contas/eventos demo em produção, não corra o `db seed` ou apague-os depois (a semente também cria as categorias, que **são necessárias**: se não correr a semente, crie as 11 categorias manualmente).

## 8. Tarefas agendadas (cron-job.org)

O Vercel Hobby só permite cron diário; o Billet precisa de correr a cada minuto (expirar reservas e enviar emails).

1. cron-job.org → **Create cronjob**.
2. URL: `https://<dominio>/api/internos/manutencao` · Método: **POST** · Agenda: **cada 1 minuto**.
3. Cabeçalho: `Authorization: Bearer <CRON_SEGREDO>`.
4. Active notificações de falha. Teste com "Test run": deve devolver 200.

Teste manual:
```bash
curl -i -X POST https://<dominio>/api/internos/manutencao -H "Authorization: Bearer <CRON_SEGREDO>"
```

## 9. Verificação final (checklist)

- [ ] Início abre com hero, destaques e imagens.
- [ ] Registar conta → chega email de verificação (veja Brevo → Logs) → confirmar.
- [ ] Criar evento com imagem → imagem aparece no Cloudinary → entra como `PENDENTE`.
- [ ] Entrar como admin (`/administracao`) → publicar o evento.
- [ ] Comprar ingresso (pagamento simulado) → ingresso em "Meus ingressos" com QR.
- [ ] Cron-job.org mostra execuções 200 a cada minuto.
- [ ] Vercel → **Logs** sem erros 500.

## 10. Domínio próprio (opcional)

Vercel → Project → **Settings → Domains** → adicionar → configurar DNS conforme indicado. Depois actualize `APP_URL` e faça **Redeploy**; actualize também o URL no cron-job.org e o remetente no Brevo.

## 11. Resolução de problemas

| Erro | Causa | Solução |
|---|---|---|
| `Type error` no build (ex.: `pagamentos.ts`) | TypeScript estrito | Corra `npm run tipos` localmente, corrija, `git push` |
| `Environment variable not found: DIRECT_URL` | Falta a variável | Adicione no Vercel (Settings → Environment Variables) e **Redeploy** |
| `P1001` / timeout ao ligar | Neon a "acordar" (cold start) ou URL errada | Repita; confirme `sslmode=require` |
| `The table public.X does not exist` | Migrações não aplicadas | Passo 7 |
| `prisma migrate` bloqueia / `prepared statement` | Usou URL pooled nas migrações | Use `DIRECT_URL` (directa) |
| Emails não chegam | Remetente não verificado / credenciais | Brevo → Logs; confira `EMAIL_REMETENTE`; veja tabela `Email` (estado `FALHADO`, campo `erro`) |
| Reservas não expiram / emails parados | Cron parado | Veja histórico no cron-job.org; confirme o segredo |
| Upload falha com 413 | Limite de 4,5 MB do corpo no Vercel | Reduza o tamanho/número de ficheiros (doc 13) |
| Alterei variáveis e nada mudou | Variáveis só aplicam em novo deploy | **Deployments → ⋯ → Redeploy** |
| Ligações a mais no Neon | Muitas instâncias serverless | Use sempre a URL pooled em `DATABASE_URL` |
