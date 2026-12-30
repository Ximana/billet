# Billet

Plataforma de venda e gestão de ingressos para Angola. **Next.js 15 (App Router) + TypeScript + PostgreSQL (Prisma)**, tudo no mesmo projecto: interface, API e base de dados.

## 📚 Documentação

Tudo o que uma pessoa nova precisa está em **[`docs/`](docs/README.md)**: primeiros passos, arquitectura, base de dados, API, design system, **implantação no Vercel**, **o que fazer após cada actualização**, variáveis de ambiente, testes, contribuição, operação, pagamentos reais e roadmap. Ver também [`CONTRIBUTING.md`](CONTRIBUTING.md) e [`CHANGELOG.md`](CHANGELOG.md).

## Arranque

```bash
cp .env.example .env            # e defina SESSAO_SEGREDO (openssl rand -base64 48)
docker compose up -d            # PostgreSQL (:5432) e Mailpit (SMTP :1025, caixa de correio em http://localhost:8025)
npm install
npm run bd:migrar -- --name inicial   # se já tinha a base de dados anterior: --name verificacao_email (ver «Actualizar»)
npm run bd:semente              # categorias, eventos e contas de demonstração
npm run dev                     # http://localhost:3000
```

Contas da semente (palavra-passe `SEMENTE_PALAVRA_PASSE`, a definir no `.env`; só em base de dados local):
`paulo@billetangola.ao` (organizador, tem o evento de propriedade intelectual) e `admin@billetangola.ao` (administrador).

Em produção: `npm run build && npm run bd:implantar && npm start`, com uma tarefa agendada (ver «Emails» e «Manutenção»).

## Actualizar a partir da versão anterior

**Da v0.5 para a v0.6 (Cloudinary):** `npm install` (nova dependência `cloudinary`), crie uma conta em cloudinary.com e defina `CLOUDINARY_URL` no `.env` (ver «Imagens e Cloudinary»). Sem migração da base de dados. Para passar para o Cloudinary as imagens já carregadas em disco: `npm run imagens:migrar -- --simular` e depois `npm run imagens:migrar`.

**Da v0.4 para a v0.5 (desempenho):** `npm install` (nova dependência `sharp`) e `npm run bd:migrar -- --name desempenho` (só acrescenta índices; não altera dados). A estrutura de `Evento` ganhou o campo `categoriaNome` no tipo (não na base de dados) e o ingresso deixou de trazer o QR embutido.

**Da v0.3 para a v0.4 (verificação de email):**

A migração acrescenta `emailVerificadoEm` aos utilizadores, que fica vazio para as contas **já existentes**: sem isso, elas ficariam bloqueadas até confirmarem o email. Para as aceitar como confirmadas, execute uma vez depois de migrar:

```sql
UPDATE "Utilizador" SET "emailVerificadoEm" = now() WHERE "emailVerificadoEm" IS NULL;
```

(A semente já cria as contas de demonstração confirmadas.)

## Verificação de email

- No registo envia-se uma ligação de confirmação (token de 32 bytes, guardado só como hash, válido 24 h, uso único). A ligação abre `/verificar-email?token=…`, onde um botão faz o `POST` de confirmação: assim, verificadores de ligações nos clientes de email não consomem o token.
- **Sem email confirmado não se pode comprar nem criar eventos** (API: 403 «Confirme o seu email para continuar»; páginas: redirecção para `/verificar-email`). Uma faixa por baixo do cabeçalho avisa e permite reenviar (máx. 3 por 15 min).
- **Ingressos oferecidos a um email só passam para a conta quando esse email é confirmado.** Registar-se com o email de outra pessoa não dá acesso aos ingressos dela. Ofertas a contas ainda por confirmar ficam pendentes até lá.
- Depois de confirmar, é enviado o email de boas-vindas. O painel de administração mostra quem ainda não confirmou.

## Testes

```bash
docker compose up -d bd-teste   # PostgreSQL só para testes, em :5433
npm run test:unitarios          # rápidos, sem base de dados
npm test                        # unitários + integração (recria o esquema em DATABASE_URL_TESTE)
npm run test:observar           # modo interactivo
```

- **Segurança dos dados:** os testes só usam `DATABASE_URL_TESTE` e recusam correr se o nome da base de dados não contiver «teste». Nunca tocam na base de desenvolvimento.
- **`testes/unitarios/`** — formatação, validação (zod), modelos de email (escape de HTML, anexos QR, ligações), fornecedor de pagamentos simulado, assinatura HMAC do webhook, limitador, tratamento de erros da API e verificação de origem (CSRF).
- **`testes/integracao/`** (PostgreSQL real) — registo, verificação e recuperação de palavra-passe; reservas **sem overselling com pedidos simultâneos**, tudo-ou-nada e expiração; pagamentos Express/referência, confirmação **idempotente**, confirmação tardia (com e sem lugares) e reembolsos; controlo de acessos de **uso único** mesmo com leituras simultâneas; ofertas, relatórios e permissões por evento; decisões de administração; fila de emails (tentativas, claim atómico, recuperação de envios presos); rota do webhook.
- Os emails são interceptados (`testes/preparar.ts`) e o SMTP é simulado: nenhum teste envia correio.
- **Integração contínua:** `.github/workflows/ci.yml` corre tipos, lint e testes com PostgreSQL em cada push e pull request.
- Não incluídos: testes de interface (E2E) e de carga.

## Desempenho

O que foi feito para o site carregar depressa e continuar rápido com mais tráfego:

| Técnica | Efeito |
|---|---|
| **Páginas públicas em cache (ISR).** O layout já não lê cookies nem a base de dados, por isso a página inicial e as páginas de evento são servidas de cache (`revalidate = 60`) e regeneradas em segundo plano. | Resposta imediata, sem ir à base de dados em cada visita; pronto para CDN |
| **Invalidação exacta por etiquetas.** Uma venda/reserva/expiração refresca só a página desse evento; publicar, arquivar ou abrir/fechar vendas refresca listas, categorias e a página. | Dados frescos sem sacrificar a cache |
| **Cache de dados em dois níveis** (`unstable_cache` entre pedidos + `cache()` do React no mesmo pedido). | Metadados e página partilham a mesma leitura; categorias 5 min, listas e eventos 60 s |
| **Sessão resolvida no navegador.** Uma «pista» (cookie legível, só nome/papel, nunca autentica) desenha o cabeçalho de imediato e o servidor confirma depois. Visitantes anónimos não fazem nenhum pedido extra. | Torna possível servir tudo de cache; sem saltos de layout (espaço reservado) |
| **Consultas leves e paginadas.** Cartões leem 8 colunas (sem descrição nem tipos de ingresso), 24 por página, `count` em paralelo; o nome da categoria vem no mesmo evento; a sessão não carrega o hash da palavra-passe; novos índices compostos (`estado+categoria+data`, `estado+destaque+data`, FKs de itens e ingressos). | Menos dados lidos, enviados e renderizados |
| **Streaming e esqueletos.** `Suspense` + `loading.tsx`: cabeçalho, pesquisa e títulos aparecem logo, os resultados chegam depois. | Desempenho percebido; zero saltos |
| **Imagens no Cloudinary.** Armazenadas e entregues pela CDN (AVIF/WebP, largura e recorte certos por ecrã, `preconnect`); fotos reduzidas no telemóvel antes do envio; `priority` só nas imagens visíveis ao abrir (LCP) e carregamento diferido nas restantes; fundos só pedem imagens que existem (sem 404s). Ver «Imagens e Cloudinary». | Ficheiros 5–10× menores, LCP melhor, menos CPU e tráfego no servidor |
| **QR sob pedido.** Em vez de gerar e embutir um PNG em base64 por ingresso em cada visita, cada `<img loading="lazy">` pede um SVG de ≈2 KB, guardado para sempre no navegador. | `/meus-ingressos` deixa de ser pesado |
| **Menos trabalho no cliente.** Favoritos com uma só leitura de `localStorage` para todos os cartões; `content-visibility: auto` no que está fora do ecrã; a consulta do pagamento pausa com o separador em segundo plano. | Menos CPU e menos pedidos |
| **Caminho quente do pagamento.** A consulta a cada 4 s trata só do pedido em causa (`expirarSeVencido`), em vez de varrer a tabela de pedidos. | A carga não cresce com o número de pedidos |
| **HTTP.** `Cache-Control` público nas APIs de catálogo, cache longa para imagens e ficheiros imutáveis, compressão, `poweredByHeader` desligado. | Menos tráfego até à origem |

### Medir
- **Visitantes reais:** 20 % das sessões enviam LCP, INP, CLS, FCP e TTFB para `/api/metricas`, que os escreve nos logs como `{"tipo":"web-vital",...}` (fácil de agregar). Objectivos: **LCP < 2,5 s, INP < 200 ms, CLS < 0,1**.
- **Em laboratório:** `npm run build && npm start` e Lighthouse (Chrome DevTools, perfil «Mobile»). A tabela de rotas do `next build` mostra quais são estáticas/ISR (○/●) e quais dinâmicas (ƒ).

### Produção — o que convém saber
- **Pool de ligações:** ajuste `connection_limit` no `DATABASE_URL` (regra: ligações totais da base ÷ nº de instâncias). Em ambientes *serverless*, use PgBouncer ou um pooler gerido.
- **Várias instâncias:** a cache do Next (`unstable_cache` e as páginas ISR) é por instância e `revalidateTag` só invalida a da instância que o executa. Com mais de uma instância configure um *cache handler* partilhado (Redis) — o TTL de 60 s limita a desactualização enquanto isso não existir.
- **CDN:** as páginas e APIs públicas já enviam `s-maxage`/`stale-while-revalidate`; ponha uma CDN à frente. **Não** faça cache de `/api/auth/*`, `/api/pagamentos/*` nem das páginas com sessão (já enviam `no-store`/`private`).
- **Build:** pré-renderiza a página inicial, por isso precisa de `DATABASE_URL` acessível e migrada (no CI, um serviço PostgreSQL).
- **Pesquisa com muitos eventos:** a pesquisa usa `LIKE '%termo%'`. Acima de alguns milhares de eventos, acelere-a com um índice trigram (SQL, fora do Prisma):
  ```sql
  CREATE EXTENSION IF NOT EXISTS pg_trgm;
  CREATE INDEX CONCURRENTLY "Evento_textoPesquisa_trgm" ON "Evento" USING gin ("textoPesquisa" gin_trgm_ops);
  ```
- **Imagens:** o herói da página inicial usa `public/imagens/heroi-esquerda.jpg` e `heroi-direita.jpg` (extraídas do PDF de design); mantenha-as leves (ver `docs/05-design-system.md`).
- **Ficheiros enviados:** vão para o Cloudinary; os de versões anteriores continuam a ser servidos do disco até serem migrados.

## Imagens e Cloudinary

- **Armazenamento.** Os cartazes, fotos e vídeos dos eventos são enviados pelo servidor para o Cloudinary (`src/servidor/armazenamento/`). A base de dados guarda o URL HTTPS devolvido. Antes do envio, o servidor valida que a imagem é real, corrige a orientação, reduz a 1600 px, converte para WebP e remove metadados (EXIF/GPS).
- **Entrega.** `ImagemCloudinary` (`next/image` com carregador próprio) pede à CDN do Cloudinary o tamanho exacto de cada ecrã, em AVIF/WebP (`f_auto,q_auto`), já recortado em 3:4 com foco no conteúdo (`c_lfill,g_auto`). O servidor da aplicação não processa nem serve estas imagens. `preconnect` à CDN no layout.
- **Envio mais rápido.** O formulário de criar evento reduz as fotos no telemóvel (1600 px, WebP/JPEG) antes de as enviar: poupa dados e tempo em redes lentas.
- **Robustez.** Envios em paralelo, tudo ou nada: se um falhar, ou se a gravação do evento falhar, os ficheiros já enviados são apagados (sem órfãos). Falhas transitórias do Cloudinary (rede, 5xx, 429) repetem com espera crescente.
- **Variáveis:** `CLOUDINARY_URL` (ou `CLOUDINARY_CLOUD_NAME` + `CLOUDINARY_API_KEY` + `CLOUDINARY_API_SECRET`) e `CLOUDINARY_PASTA` (opcional).
- **Desenvolvimento e testes** sem `CLOUDINARY_*` usam o disco (`ARMAZENAMENTO_DIR`). Em produção, sem Cloudinary os carregamentos são recusados (o disco costuma ser apagado a cada implantação), salvo `PERMITIR_ARMAZENAMENTO_LOCAL=true` com volume persistente.
- **Ficheiros antigos** (`/api/ficheiros/…`) continuam a funcionar até serem migrados com `npm run imagens:migrar` (opção `--apagar-locais` remove os locais depois de enviados).
- **Limite de tamanho:** o envio passa pelo servidor (valida e prepara). Em plataformas com limite de corpo de pedido (ex.: 4,5 MB na Vercel) os vídeos grandes exigem envio directo do navegador ao Cloudinary (carregamento assinado).

## Painel de administração (`/administracao`)

Só para contas com papel `ADMIN` (os outros recebem 404). Ligação no menu da conta.

| Secção | O que faz |
|---|---|
| Resumo | Receita bruta, ingressos emitidos, utilizadores, eventos publicados e alertas (eventos pendentes, reembolsos, emails falhados) |
| Eventos | Aprovar, **recusar com motivo**, arquivar e republicar; mostra descrição, contactos, IBAN e lotação. O organizador é avisado por email |
| Reembolsos | Pedidos pagos depois de expirar sem lugares livres: depois de reembolsar no fornecedor, «Marcar reembolsado» avisa o cliente |
| Utilizadores | Pesquisa por nome/email e alteração de papel (ninguém altera o seu próprio) |
| Emails | Histórico da fila, erros e reenvio manual |

## Emails

- Os emails são **guardados numa fila** (tabela `Email`) e enviados por SMTP (nodemailer) logo a seguir à resposta ao utilizador (`after()`), sem atrasar nem quebrar a operação. Falhas são repetidas até 5 vezes pela tarefa de manutenção; envios interrompidos são recuperados.
- Enviados: boas-vindas, **confirmação de compra com os ingressos e QR**, oferta de ingressos, evento recebido, evento aprovado/recusado, recuperação de palavra-passe e reembolso (pendente/concluído). Modelos em `src/servidor/email/modelos.ts`.
- Em desenvolvimento, veja tudo em http://localhost:8025 (Mailpit). Em produção, configure `SMTP_*`, `EMAIL_REMETENTE` e `APP_URL` (e SPF/DKIM no domínio).

## Recuperação de palavra-passe

`/esqueci-palavra-passe` envia uma ligação (token aleatório de 32 bytes, guardado só como hash SHA-256, válida 1 hora, uso único). Ao redefinir, **todas as sessões abertas são terminadas**. A resposta é igual exista ou não a conta.

## Manutenção agendada

`GET` ou `POST /api/internos/manutencao` com `Authorization: Bearer $CRON_SEGREDO`, a cada 1–5 minutos (Vercel Cron, cron do sistema, etc.): liberta reservas expiradas e processa a fila de emails.

## Arquitectura

```
prisma/                  schema.prisma, semente.ts, dados de demonstração
src/
├── app/
│   ├── (páginas)        Componentes de servidor: lêem dos serviços directamente
│   └── api/             Route Handlers (REST/JSON) para os componentes de cliente e integrações
├── servidor/            Código que só corre no servidor ('server-only')
│   ├── servicos/        Regras de negócio: eventos, pedidos, pagamentos, ingressos, utilizadores, categorias
│   ├── autenticacao/    Sessão (JWT em cookie httpOnly) e palavras-passe (bcrypt)
│   ├── pagamentos/      Interface do fornecedor + implementação simulada
│   ├── validacao/       Esquemas zod
│   ├── email/           Fila de saída (SMTP) e modelos das mensagens
│   ├── cache/           Leituras públicas em cache (unstable_cache + React cache) e invalidação por etiquetas
│   ├── bd.ts, http.ts, erros.ts, limitador.ts, email.ts
│   ├── armazenamento/   Cloudinary (produção) ou disco (dev/testes): validação com sharp, envio, limpeza
├── servicos/api.ts      Cliente fetch usado nos componentes de cliente
├── componentes/  contextos/  ganchos/  tipos/  utilitarios/
testes/                  unitarios/, integracao/, ajuda/ (fábricas e utilitários)
```

Princípios: páginas de servidor chamam os **serviços** (sem HTTP interno); a API chama os mesmos serviços; **toda a validação e todos os preços são decididos no servidor** (o carrinho do navegador é só conveniência).

## Fluxo de compra

1. `POST /api/pedidos` valida os itens, recalcula preços e **reserva** os lugares numa transacção (`UPDATE … WHERE disponíveis >= q`, sem overselling). A reserva dura 10 minutos.
2. `POST /api/pagamentos` cria o pagamento (Multicaixa Express ou referência) através do fornecedor.
3. O cliente consulta `GET /api/pagamentos/:id` (a cada 4 s) e/ou o fornecedor chama `POST /api/pagamentos/webhook`.
4. Ao confirmar, `confirmarPedido` (idempotente) converte reservas em vendas e **emite os ingressos** com código `BLT-XXXXXXXXXX` (QR em `/meus-ingressos`, gerado sob pedido).
5. Reservas expiradas voltam ao stock (`libertarPedidosExpirados`). Pagamento confirmado depois de expirar e sem lugares → pedido `REEMBOLSAR`.

**Fornecedor simulado:** Express confirma após 8 s, referência após 20 s; números terminados em `0000` são recusados. Só é aceite em produção com `PERMITIR_PAGAMENTOS_SIMULADOS=true`. Para o real (EMIS), implemente `FornecedorPagamento` e escolha-o em `obterFornecedor()`.

Webhook: corpo JSON `{ "referenciaExterna": "...", "estado": "CONFIRMADO" | "FALHADO" }` com cabeçalho `x-assinatura` = HMAC-SHA256 (hex) do corpo bruto usando `PAGAMENTOS_SEGREDO_WEBHOOK`.

## API

| Método e rota | Acesso | Descrição |
|---|---|---|
| `POST /api/auth/registar`, `/entrar`, `/sair` · `GET /api/auth/eu` | público/sessão | Autenticação (limite de tentativas) |
| `GET /api/categorias` · `GET /api/eventos?q=&categoria=&pagina=` · `GET /api/eventos/:id` | público | Catálogo (só publicados; listas paginadas e leves; `Cache-Control` público) |
| `POST /api/eventos` | sessão | Cria evento (multipart: `dados`, `principal`, `galeria`); fica `PENDENTE` |
| `POST /api/pedidos` · `POST /api/pagamentos` · `GET /api/pagamentos/:id` | sessão | Compra |
| `POST /api/pagamentos/webhook` | assinatura HMAC | Confirmação do fornecedor |
| `GET /api/ingressos` · `GET /api/ingressos/:codigo/qr` | sessão | Meus ingressos; QR em SVG sob pedido (cache imutável) |
| `POST /api/metricas` | público (limitado) | Recebe Web Vitals reais dos visitantes (LCP, INP, CLS…) |
| `POST /api/ingressos/validar` | organizador/admin | Controlo de acessos: `{ "codigo": "BLT-…" }`, uso único |
| `GET /api/gestao/eventos` · `PATCH …/:id/vendas` · `POST …/:id/ofertas` · `GET …/:id/relatorio` | dono do evento | Gestão, cortesias, relatório CSV |
| `POST /api/admin/eventos/:id/decisao` | administrador | `{ decisao: PUBLICADO \| RECUSADO \| ARQUIVADO, motivo? }` |
| `POST /api/admin/pedidos/:id/reembolsar` · `PATCH /api/admin/utilizadores/:id/papel` · `POST /api/admin/emails/:id/reenviar` | administrador | Reembolsos, papéis, reenvio de emails |
| `POST /api/auth/esqueci-palavra-passe` · `POST /api/auth/redefinir-palavra-passe` | público | Recuperação de palavra-passe |
| `GET/POST /api/internos/manutencao` | segredo (cron) | Reservas expiradas e fila de emails |
| `GET /api/ficheiros/:nome` | público | Só ficheiros antigos em disco (os novos vêm do Cloudinary) |

Erros: `{ "erro": "mensagem", "campos"?: { campo: "mensagem" } }`.

## Segurança

Palavras-passe com bcrypt (custo 12); sessão em cookie `httpOnly`, `SameSite=Lax`, `Secure` em produção; verificação de `Origin` em todas as mutações; validação zod; dinheiro em inteiros (kwanzas); acesso a eventos de terceiros devolve 404; carregamentos limitados por tipo e tamanho.

## Pendente para produção

- **Pagamentos reais** (EMIS/Multicaixa): implementar `FornecedorPagamento`. O reembolso em si é feito fora da plataforma.
- **Limitador** em memória → Redis se houver várias instâncias; **ficheiros:** já no Cloudinary.
- Auditoria das acções de administração, testes de interface (E2E) e de carga.
