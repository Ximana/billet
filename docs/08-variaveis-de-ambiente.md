# 08 — Variáveis de ambiente

Modelo: `.env.example` (copie para `.env`; **nunca** faça commit de `.env`). Em produção definem-se no Vercel (Settings → Environment Variables).

| Variável | Obrig. | Local | Produção | Descrição / onde obter |
|---|---|---|---|---|
| `DATABASE_URL` | sim | `postgresql://billet:billet@localhost:5432/billet?schema=public&connection_limit=10&pool_timeout=10` | URL **pooled** do Neon | Ligação da aplicação |
| `DIRECT_URL` | sim | igual à `DATABASE_URL` (sem parâmetros de pool) | URL **directa** do Neon | Usada pelo Prisma nas migrações |
| `DATABASE_URL_TESTE` | só testes | `…localhost:5433/billet_teste…` | **não definir** | BD descartável; o nome TEM de conter "teste" |
| `SESSAO_SEGREDO` | sim | qualquer ≥ 32 car. | `openssl rand -base64 48` | Assina o JWT. Mudar = fecha todas as sessões |
| `APP_URL` | sim | `http://localhost:3000` | URL público do site | Ligações nos emails; sem barra final |
| `PAGAMENTOS_FORNECEDOR` | sim | `simulado` | `simulado` até haver EMIS | Escolhe o fornecedor |
| `PERMITIR_PAGAMENTOS_SIMULADOS` | prod. | — | `true` só enquanto for demonstração | Em produção o fornecedor simulado é recusado sem isto |
| `PAGAMENTOS_SEGREDO_WEBHOOK` | sim | qualquer | aleatório | HMAC do webhook |
| `CRON_SEGREDO` | sim | qualquer | aleatório | `Authorization: Bearer …` da manutenção |
| `SMTP_HOST` | sim | `localhost` | `smtp-relay.brevo.com` | |
| `SMTP_PORTA` | sim | `1025` | `587` | |
| `SMTP_SEGURO` | sim | `false` | `false` (STARTTLS na 587) | `true` só para a porta 465 |
| `SMTP_UTILIZADOR`, `SMTP_PALAVRA_PASSE` | prod. | vazio | login e SMTP key do Brevo | |
| `EMAIL_REMETENTE` | sim | `Billet <nao-responder@billetangola.ao>` | remetente **verificado** no Brevo | |
| `CLOUDINARY_URL` | alt. | vazio | `cloudinary://key:secret@cloud` | Alternativa às três abaixo |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | prod.* | vazio | painel Cloudinary | *Uma das duas formas é obrigatória em produção |
| `CLOUDINARY_PASTA` | não | `billet/eventos` | `billet/eventos` | |
| `ARMAZENAMENTO_DIR` | dev | `./armazenamento` | — | Disco local (só sem Cloudinary) |
| `PERMITIR_ARMAZENAMENTO_LOCAL` | não | `false` | `false` | `true` só com volume persistente |
| `SEMENTE_PALAVRA_PASSE` | semente local | — | não definir | Palavra-passe das contas demo (só bases de dados locais) |
| `ADMIN_DOIS_FACTORES` | não | `false` | `true` | Código por email no início de sessão dos administradores |

## Regras

- Segredos diferentes por ambiente. Nunca reutilize os de produção em local.
- Variáveis novas: acrescentar ao `.env.example` **e** a esta tabela no mesmo PR.
- `NEXT_PUBLIC_*` fica exposto no browser — **nunca** ponha segredos aí (o projecto não usa nenhuma).
- Alterar variáveis no Vercel só tem efeito após novo deploy.

## Pagamentos (opcionais)

| Variável | Omissão | Efeito |
|---|---|---|
| `COMISSAO_INGRESSOS_PERCENTAGEM` | 10 | Comissão da Billet sobre cada ingresso vendido |
| `PAGAMENTOS_PRAZO_EXPRESS_MIN` | 10 | Minutos de reserva no Multicaixa Express |
| `PAGAMENTOS_PRAZO_REFERENCIA_MIN` | 60 | Minutos de validade da referência |
