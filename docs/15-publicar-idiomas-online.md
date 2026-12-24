# 15 · Publicar a versão com idiomas (Vercel + Neon)

Passo a passo para actualizar o site que já está online. O site continua no ar durante todo o processo.

**Resumo:** cópia de segurança → substituir os ficheiros numa branch → migrar o Neon → testar no preview → publicar.

**Não precisa de:** variáveis de ambiente novas, dependências novas, nem de alterar o cron-job.org, o Cloudinary ou o Brevo.

> **Nunca execute contra o Neon de produção:** `prisma migrate dev`, `prisma migrate reset`, `prisma db push` ou `npm run bd:semente`. Podem apagar ou repor dados.

## Antes de começar

Precisa de:

- Node.js 22 e Git instalados no computador;
- o repositório do projecto no computador (`git clone <endereço-do-repositório>`);
- acesso às contas Vercel e Neon;
- as duas ligações do Neon (botão **Connect** no painel do projecto):
  - **pooled** (o endereço contém `-pooler`), para `DATABASE_URL`;
  - **directa** (com "Connection pooling" desligado), para `DIRECT_URL`.

As ligações contêm a palavra-passe da base de dados. Não as grave em ficheiros do repositório nem as partilhe.

## 1. Cópia de segurança no Neon

No painel do Neon: **Branches → Create branch**, a partir da branch de produção. Dê um nome como `antes-dos-idiomas`. É uma fotografia da base de dados neste momento.

## 2. Criar uma branch no projecto

Na pasta do repositório:

```bash
git checkout main
git pull
git status
git checkout -b feat/idiomas
```

O `git status` deve indicar que não há alterações por gravar.

## 3. Substituir os ficheiros

1. Descompacte `billet_idiomas.zip` numa pasta à parte.
2. No repositório, **apague a pasta `src` inteira**. É obrigatório: as páginas mudaram para `src/app/[idioma]/` e as antigas, se ficarem, fazem o build falhar.
3. Copie **todo o conteúdo** da pasta `app` do zip (incluindo `.github`, `.gitignore` e `.env.example`) para a raiz do repositório e aceite substituir. Não apague `.git` nem o seu `.env`.

Para apagar a pasta `src`:

```bash
# macOS / Linux / Git Bash
rm -rf src
```

```powershell
# Windows PowerShell
Remove-Item -Recurse -Force src
```

Depois confirme o que mudou:

```bash
git add -A
git status
git diff --cached --stat
```

> Se alterou o projecto **depois** de o enviar para esta actualização, essas alterações podem ter sido substituídas. Reveja com `git diff --cached` antes de continuar.

## 4. Verificar no computador

```bash
npm ci
npm run tipos
```

O `tipos` deve terminar sem erros.

## 5. Migrar a base de dados no Neon

A migração `20261223170000_idioma_utilizador` acrescenta a coluna `idioma` à tabela `Utilizador`, com o valor `pt-AO`. Não apaga nada, e o site actual continua a funcionar com ela. **Faça este passo antes de publicar o código**: o código novo sem a coluna dá erro.

**Windows PowerShell:**

```powershell
$env:DATABASE_URL="<ligação pooled>"
$env:DIRECT_URL="<ligação directa>"
npx prisma migrate status
```

**macOS / Linux / Git Bash:**

```bash
export DATABASE_URL="<ligação pooled>"
export DIRECT_URL="<ligação directa>"
npx prisma migrate status
```

O resultado deve indicar que **só** `20261223170000_idioma_utilizador` está por aplicar. Se aparecerem outras, ou um erro, pare e veja [Problemas](#problemas). Se estiver certo, na mesma janela:

```bash
npx prisma migrate deploy
```

No fim, retire as ligações da sessão:

```powershell
Remove-Item Env:DATABASE_URL, Env:DIRECT_URL
```

```bash
unset DATABASE_URL DIRECT_URL
```

Não crie a coluna à mão no editor SQL do Neon: o Prisma deixaria de saber que a migração foi aplicada.

## 6. Enviar para o GitHub e testar o preview

```bash
git commit -m "feat: idiomas pt-AO, pt-PT e inglês"
git push -u origin feat/idiomas
```

No GitHub, abra um **Pull Request** para `main`. A Vercel cria um endereço de **preview**. Abra-o e faça as verificações do passo 8.

O preview usa as variáveis do ambiente **Preview** da Vercel. Se apontarem para a base de dados de produção, o que criar nos testes fica no site real.

**Sobre os testes do GitHub (CI):** é provável que apareçam a vermelho. Há dois testes desactualizados, que não têm a ver com os idiomas:

| Teste | Motivo |
|---|---|
| `esquemas.test.ts` → "rejeita quantidade acima de 10…" | O teste espera o limite de 10 ingressos; o código permite 50 |
| `administracao.test.ts` → "soma a receita…" | O teste espera 2 contadores de pendências; o código devolve 5 |

Se falharem **só estes dois**, pode avançar. A Vercel publica na mesma. Se o GitHub impedir o merge por causa do CI, é porque a branch `main` está protegida e os testes têm de ser actualizados primeiro.

## 7. Publicar

No Pull Request, clique em **Merge pull request**. A Vercel publica automaticamente. Acompanhe em **Vercel → Deployments** até aparecer **Ready**.

**Se o projecto não estiver ligado ao GitHub**, publique a partir da pasta do projecto, depois do passo 5:

```bash
npx vercel          # preview
npx vercel --prod   # produção
```

## 8. Verificar online

- [ ] A página inicial abre em português (AO).
- [ ] O selector no cabeçalho muda para PT e EN, e a escolha mantém-se ao mudar de página.
- [ ] `https://<o-seu-site>/en/sobre` abre a página em inglês.
- [ ] No telemóvel, o cabeçalho e o selector aparecem sem cortes.
- [ ] Consegue iniciar sessão com uma conta existente.
- [ ] Uma compra de teste (pagamento simulado), com o site em inglês, gera o ingresso e o email chega em inglês.
- [ ] **Vercel → Logs** sem erros 500.

As contas existentes recebem emails em português (AO) até o utilizador escolher outro idioma no cabeçalho.

## Voltar atrás

Na Vercel: **Deployments →** último deployment bom **→ ⋯ → Promote to Production**. A coluna nova pode ficar na base de dados, porque o código antigo ignora-a. Não é preciso repor o Neon.

Depois, para o `main` não voltar a publicar a versão nova, use **Revert** no Pull Request.

## Problemas

| Sintoma | Causa provável | Solução |
|---|---|---|
| `The column Utilizador.idioma does not exist` | A migração não foi aplicada nesta base de dados | Repita o passo 5 com as ligações certas |
| `Environment variable not found: DIRECT_URL` | Falta a variável nesta janela | Defina as duas, como no passo 5 |
| `P1001: Can't reach database server` | O Neon estava suspenso ou o endereço está errado | Espere uns segundos, repita e confirme o endereço |
| `P3005: The database schema is not empty` ou várias migrações por aplicar | As tabelas foram criadas sem o histórico de migrações | **Não faça reset.** Guarde a mensagem completa e peça ajuda antes de continuar |
| `prepared statement` ou a migração fica parada | `DIRECT_URL` tem o endereço pooled | Use a ligação sem `-pooler` |
| Build falha com páginas em conflito | A pasta `src` antiga não foi apagada | Repita o passo 3 |
