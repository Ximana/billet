# 02 — Arquitectura

## Visão geral

```
Browser ──► Next.js (App Router, Vercel)
              ├─ Páginas (RSC)  src/app/**/page.tsx       ← leem via serviços (cache + ISR)
              ├─ Rotas API      src/app/api/**/route.ts   ← validam, autorizam, chamam serviços
              └─ Servidor       src/servidor/**           ← regras de negócio + acesso a dados
                    ├─ Prisma ──► PostgreSQL (Neon)
                    ├─ Cloudinary (imagens/vídeos)
                    ├─ SMTP Brevo (emails, via fila na BD)
                    └─ Fornecedor de pagamentos (simulado | EMIS)
cron-job.org ──► POST /api/internos/manutencao (cada minuto)
```

## Estrutura de pastas

```
prisma/                schema.prisma, migrations/, semente.ts, dados-demo.ts
public/imagens/        logótipos, hero, fotos de eventos e categorias (extraídas do PDF)
scripts/               utilitários (migrar-imagens.ts)
src/app/               rotas (páginas + api). Cada pasta = uma URL.
src/componentes/       React: layout/, ui/, eventos/, pagamento/, autenticacao/, ingressos/, carrinho/, administracao/
src/servidor/          Só corre no servidor (importa 'server-only')
  ├─ servicos/         regras de negócio: eventos, pedidos, pagamentos, ingressos, utilizadores, administracao, notificacoes, categorias
  ├─ autenticacao/     sessão JWT (jose), guardas exigirUtilizador / exigirUtilizadorVerificado / exigirAdmin
  ├─ pagamentos/       interface FornecedorPagamento + fornecedor simulado
  ├─ email/            modelos, transporte SMTP, fila
  ├─ relatorios/       PDF e Excel (.xlsx) de vendas, sem dependências (pdf.ts, xlsx.ts, zip.ts, logo.ts)
  ├─ armazenamento/    Cloudinary / disco local
  ├─ cache/            unstable_cache + etiquetas (tags)
  ├─ validacao/        esquemas zod
  ├─ bd.ts · erros.ts · http.ts · imagens.ts · limitador.ts
src/tipos/             tipos partilhados cliente/servidor
testes/                unitarios/, integracao/, ajuda/ (fábricas), globalSetup.ts
.github/               workflows/ci.yml, pull_request_template.md
docs/                  esta documentação
```

### Regras de camadas (obrigatórias)

1. **Rotas API e páginas não falam com o Prisma directamente**; chamam `servicos/*`.
2. Tudo em `src/servidor` importa `'server-only'`: o build falha se for puxado para o cliente.
3. Erros de negócio usam `src/servidor/erros.ts` (`naoEncontrado`, `conflito`, …); a rota converte-os em JSON `{ erro, campos? }` via `http.ts`.
4. Validar entrada com **zod** (`validacao/`), nunca confiar no cliente.
5. Dinheiro = **inteiros em kwanzas**. Nunca `float`.
6. Mutações verificam o cabeçalho `Origin` (CSRF).
7. Acesso a recursos de terceiros devolve **404** (não revela existência).

## Sessões do evento e tipos de ingresso

- Um evento tem 1–30 **sessões** (`SessaoEvento`: data, início, fim, local). Os campos `dataInicio`, `dataFim`, `horario` e `local` do `Evento` guardam o **resumo** (calculado em `utilitarios/sessoes.ts`) e continuam a alimentar cartões, pesquisa, emails e ingressos; as páginas de detalhe e gestão mostram todas as sessões.
- Cada evento define os seus **tipos de ingresso** (nome livre, descrição, preço, lugares, máximo por compra; até 20).
- **Relatórios** (`GET …/relatorio?formato=pdf|xlsx|csv`): `dadosRelatorio()` calcula os números (por tipo e receita por método de pagamento, só pedidos `PAGO`) e os geradores apenas formatam.

## Sessão e autenticação

- Cookie `billet_sessao`: JWT (jose), `httpOnly`, `SameSite=Lax`, `Secure` em produção.
- Cookie legível "pista" (sem dados sensíveis) permite à interface saber se há sessão sem pedido extra.
- Palavras-passe: bcrypt custo 12. Papéis: `UTILIZADOR`, `ADMIN`. "Organizador" é quem criou o evento.
- Verificação de email obrigatória para criar eventos e comprar (`exigirUtilizadorVerificado`).

## Fluxo de compra

1. `POST /api/pedidos` — reserva lugares por **10 minutos** (`PENDENTE`).
2. `POST /api/pagamentos` — método `MULTICAIXA_EXPRESS` (telemóvel) ou `REFERENCIA` (entidade + referência). Só um pagamento activo por pedido.
3. Cliente consulta `GET /api/pagamentos/:id` a cada poucos segundos; o fornecedor confirma por consulta ou por **webhook** (HMAC SHA-256, cabeçalho `x-assinatura`).
4. `confirmarPedido` é **idempotente**: cria ingressos `BLT-XXXXXXXXXX` (uso único, QR em SVG).
5. Pedido expirado + pagamento chegado depois: se não houver lugares → `REEMBOLSAR` (revisão manual pelo admin → `REEMBOLSADO`).

Fornecedor simulado: Express confirma após 8 s; Referência após 20 s; números terminados em `0000` são recusados.

## Cache e desempenho

- Páginas públicas com `revalidate = 60` (ISR) e `unstable_cache` com **tags**; mutações chamam `revalidateTag`.
- Streaming com `Suspense` e esqueletos (`ui/Esqueletos.tsx`, `loading.tsx`).
- Fonte Poppins via `next/font` (sem pedido externo).
- Imagens: `next/image`; eventos usam Cloudinary com transformações.
- QR gerado sob pedido com cache imutável.

## Emails

Não se envia email dentro do pedido HTTP: grava-se na tabela `Email` (fila) e o cron (`/api/internos/manutencao`) envia, com repetições e estado (`EstadoEmail`). O admin pode reenviar.

## Decisões e compromissos conhecidos

| Decisão | Razão | Consequência |
|---|---|---|
| Limitador de pedidos em memória | simples, sem Redis | por instância: em serverless é aproximado → ver doc 13 |
| Fila de emails na BD + cron externo | Vercel Hobby só tem cron diário | depende do cron-job.org (doc 06) |
| Neon com pooler + ligação directa | serverless abre muitas ligações | `DATABASE_URL` (pooler) e `DIRECT_URL` (migrações) |
| Fornecedor de pagamentos por interface | trocar simulado → EMIS sem mexer no fluxo | ver doc 12 |
| Dinheiro em inteiros | evitar erros de arredondamento | formatar só na apresentação |
