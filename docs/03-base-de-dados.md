# 03 — Base de dados

PostgreSQL 16 (local: Docker; produção: Neon). ORM: Prisma 6. Esquema em `prisma/schema.prisma`.

## Ligações

| Variável | Uso | Local | Neon |
|---|---|---|---|
| `DATABASE_URL` | Aplicação (runtime) | `localhost:5432` | URL **pooled** (host contém `-pooler`) |
| `DIRECT_URL` | Migrações (`migrate dev/deploy`) | igual à anterior | URL **directa** (sem `-pooler`) |
| `DATABASE_URL_TESTE` | Testes de integração | `localhost:5433/billet_teste` | — (nunca em produção) |

O `schema.prisma` declara `url = env("DATABASE_URL")` e `directUrl = env("DIRECT_URL")`. As migrações não funcionam bem através do pooler, por isso usam sempre a directa.

## Modelos

| Modelo | Função | Pontos a saber |
|---|---|---|
| `Utilizador` | Conta | `papel` (UTILIZADOR/ADMIN); `emailVerificadoEm`; `sessoesDesde` invalida sessões antigas |
| `Categoria` | 11 categorias | `slug` único, `gradiente`, `ordem` |
| `SessaoEvento` | Uma sessão do evento | `data`, `horaInicio`, `horaFim`, `local`, **`formato`**, **`categoriaId`** (cada sessão tem os seus). `Evento.formato`/`Evento.categoriaId` são só o *resumo* (formato comum, ou «Híbrido» se misturar; categoria da 1.ª sessão) |
| `Evento` | Evento publicado por um dono | `estado`; `textoPesquisa` normalizado; `imagemPrincipal`/`galeria` = URLs Cloudinary; `destaque` aparece na página inicial |
| `SessaoEvento` | Dia, horário e local de cada sessão do evento | 1..30 por evento; `Evento.dataInicio/dataFim/horario/local` são o **resumo** (primeira/última data; «Vários horários» / «Vários locais» quando diferem) |
| `TipoIngresso` | Tipos/preços por evento (personalizados) | `nome` livre, `descricao` opcional, `limiteCompra` (por compra); `preco` em kwanzas (Int); contadores `vendidos`, `oferecidos`, `reservados`; `@@unique([eventoId, nome])` |
| `Pedido` | Compra | `expiraEm` = reserva (10 min); `total` Int; `porta` = venda à porta (pedido do organizador, ingressos sem conta) |
| `ItemPedido` | Linhas do pedido | `precoUnitario` guardado (congela o preço) |
| `Pagamento` | Tentativa de pagamento | `referenciaExterna` único (liga ao fornecedor/webhook) |
| `Ingresso` | Bilhete | `codigo` `BLT-XXXXXXXXXX` único; `usadoEm`; `origem` COMPRA/OFERTA; `emailDestinatario` p/ ofertas a quem não tem conta |
| `VerificacaoEmail`, `RedefinicaoPalavraPasse` | Tokens | Só o **hash SHA-256** é guardado |
| `Espaco` | Lugar para eventos | `estado` (PENDENTE/PUBLICADO/RECUSADO/ARQUIVADO), `preco` nulo = sob consulta, `imagens[0]` = capa, `arquivadoDe` |
| `Campanha` | Publicidade de um evento | `pacote`, `preco`, `estado`, `activaDe/activaAte`, `redesPublicadas` |
| `Influenciador` | Perfil de influenciador (1 por utilizador) | `estado`, `cacheBase`, redes sociais |
| `Proposta` | Negociação campanha ↔ influenciador | `cache`, `ultimaOfertaPor`, `comissaoPercentagem` (congelada), `repassadoEm`; único por (campanha, influenciador) |
| `MensagemProposta` | Histórico da negociação | `autor`, `texto`, `valor?` |
| `PagamentoPublicidade` | Pagamento do pacote (`SERVICO`) ou do cachê (`CACHE`) | como `Pagamento`; `referenciaExterna` único |
| `Email` | Fila de saída | `estado`, `tentativas`, `erro` |

## Máquinas de estados

- **Evento:** `PENDENTE → PUBLICADO | RECUSADO`; `PUBLICADO → ARQUIVADO`. Só `PUBLICADO` aparece ao público.
- **Pedido:** `PENDENTE → PAGO | EXPIRADO | CANCELADO`; `PENDENTE/EXPIRADO → REEMBOLSAR` (pago tarde sem lugares) `→ REEMBOLSADO`.
- **Pagamento:** `PENDENTE → CONFIRMADO | FALHADO | EXPIRADO | CANCELADO`.
- **Espaço:** `PENDENTE → PUBLICADO | RECUSADO`; `PUBLICADO/PENDENTE ↔ ARQUIVADO` (pelo dono).
- **Campanha:** `AGUARDA_PAGAMENTO → EM_ANALISE → ACTIVA | RECUSADA`.
- **Influenciador:** `PENDENTE → APROVADO | RECUSADO | SUSPENSO`.
- **Proposta:** `ABERTA → ACEITE → PAGA`; `ABERTA/ACEITE → RECUSADA | CANCELADA`.
- **Email:** `PENDENTE → A_ENVIAR → ENVIADO | FALHADO`.

## Migrações

Uma migração inicial existe: `prisma/migrations/20261206152325_init`. **Nunca edite uma migração já aplicada**; crie outra.

```bash
# 1. Edite prisma/schema.prisma
# 2. Gere e aplique em local (cria prisma/migrations/<data>_<nome>/migration.sql)
npm run bd:migrar -- --name descricao_curta
# 3. Reveja o SQL gerado, corra os testes, faça commit da pasta da migração
# 4. Em produção (Neon): aplicar com `prisma migrate deploy` — ver doc 07
```

Regras para migrações seguras em produção:

- **Adicionar** coluna opcional/com `@default`: seguro.
- **Remover/renomear** coluna ou tabela: faça em 2 passos (primeiro o código deixa de usar, depois a migração remove).
- Coluna nova obrigatória em tabela com dados: dê `@default` ou faça backfill na própria migração.
- Reveja sempre o `migration.sql`: o Prisma pode propor apagar e recriar quando renomeia.

## Semente (`prisma/semente.ts`)

`npm run bd:semente` usa `upsert`, é **idempotente** e pode correr várias vezes. Cria categorias, eventos demo (com as imagens em `public/imagens/eventos`) e contas. Recusa-se a correr numa base de dados que não seja local. Em produção use `npm run bd:categorias`, que só cria as categorias.

## Índices

Já definidos para as consultas quentes: `Evento(estado,dataInicio)`, `(estado,categoriaId,dataInicio)`, `(estado,destaque,dataInicio)`, `Pedido(estado,expiraEm)`, `Ingresso(utilizadorId,criadoEm)`, `Email(estado,criadoEm)`. Ao adicionar consultas novas frequentes, adicione o índice na mesma migração.

## Ferramentas

- `npm run bd:estudio` — explorar/editar dados (apenas local; não aponte para produção sem cuidado).
- Backups: ver doc 11.
