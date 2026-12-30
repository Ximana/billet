# Registo de alterações

Formato: [Keep a Changelog](https://keepachangelog.com/pt-BR/). Versões em `package.json`. Actualize a secção **Não lançado** em cada PR.

## Fase 2 — pagamentos e dinheiro

Ver `docs/17-fase-2.md`. Migração `20261225120000_pagamentos`; variáveis novas (opcionais): `COMISSAO_INGRESSOS_PERCENTAGEM`, `PAGAMENTOS_PRAZO_EXPRESS_MIN`, `PAGAMENTOS_PRAZO_REFERENCIA_MIN`.

## Fase 3 — funcionalidades em falta

Ver `docs/18-fase-3.md`. Migração `20261226120000_funcionalidades`. Editar e cancelar eventos, transferir e anular ingressos, reembolso após alteração, entrada por dia, «A minha conta», gestão de categorias, destaques, registo de acções e paginação.

## Fase 4 — legal e conteúdo

Ver `docs/19-fase-4.md`. Migração `20261227120000_termos`. Páginas legais, aceitação dos termos no registo e na compra, contacto, perguntas frequentes e revisão de textos.

## Fase 5 — SEO, experiência e acessibilidade

Ver `docs/20-fase-5.md`. Migração `20261228120000_preferencias`.

## Fase 6 — produção

Ver `docs/21-fase-6.md`. Migração `20261229120000_operacao`; variável nova (opcional): `ALERTAS_EMAIL`. Saúde do site (`/api/saude`), alertas de erro, cópia diária cifrada da base de dados, testes de ponta a ponta no CI, teste de carga e scripts para testar emails e DNS.

## Fase 7 — lançamento

Ver `docs/22-lancamento.md`. Sem migrações. Variáveis novas (opcionais): `ORGANIZADORES_PILOTO`, `SUPORTE_RESPONSAVEL`. Painel «Lançamento» na administração, modo piloto e testes em ecrãs de telemóvel nos três idiomas.

## Dados e guia de testes

`npm run dados:teste` (só base local), `npm run emails`, `npm run conta -- criar-admin <email>` e os documentos em `docs/testes/`.

## [Não lançado]

### Segurança e correcções
- **Migração da base de dados:** limitador partilhado, códigos de acesso e autor das ofertas.
- Semente de demonstração só em bases de dados locais; `bd:categorias` para produção; `npm run conta` para gerir contas.
- Aviso visível quando o site publicado usa pagamentos simulados.
- Câmara permitida ao próprio site (leitor de entrada); eventos terminados deixam de ser vendidos e listados; uma reserva pendente por conta e evento.
- Limites de pedidos partilhados e por conta; segundo factor opcional para administradores; limite de ofertas; CSP em modo de observação.
- Vídeos enviados directamente para o Cloudinary; o carrinho respeita o limite de cada tipo.
- `next`, `sharp`, `nodemailer` e `zod` actualizados; Dependabot activo. Ver `docs/16-fases-0-e-1.md`.

### Adicionado
- O site está disponível em português (Angola), português (Portugal) e inglês, com selector no cabeçalho. Endereços inalterados; a escolha fica num cookie (`billet_idioma`). Ligações como `/en/sobre` abrem directamente num idioma.
- Traduzidos: interface, mensagens de erro, emails (no idioma da conta do destinatário), relatórios PDF/Excel/CSV e o ingresso em PNG/PDF.
- **Migração da base de dados:** `Utilizador.idioma` (`npm run bd:implantar`).
- Páginas movidas para `src/app/[idioma]/`; textos em `src/i18n/`. Ver `docs/14-idiomas.md`.
- **Lugares para evento:** nova aba «Lugares» (`/lugares`). Proprietários cadastram espaços (tipo, localização, capacidade, preço «a partir de», comodidades, até 8 fotos, contacto) em `/lugares/cadastrar`; a administração aprova (Administração → Lugares). Quem organiza eventos procura por texto, província, tipo, capacidade e preço, vê o espaço e, com conta confirmada, os contactos do proprietário (WhatsApp, chamada, email) e pode enviar um pedido de informação por email. O proprietário edita, arquiva e reactiva em `/lugares/meus`. Cadastro gratuito.
- **Entrada com leitor de QR:** em «Gerir evento», o botão «Entrada» (`/vender/gerir/:id/entrada`) abre a câmara, lê o QR, confirma que o ingresso existe e é deste evento e invalida-o no mesmo passo (atómico: dois leitores não deixam entrar o mesmo QR duas vezes). Mostra autorizado / já utilizado / não autorizado, o histórico e quantos já entraram; aceita também o código escrito à mão.
- **Comprar na porta:** em «Gerir evento», o botão «Comprar na porta» (`/vender/gerir/:id/porta`) vende ingressos ao vivo (funciona com as vendas online encerradas). Depois da confirmação do pagamento (Multicaixa Express ou Referência), a pessoa «Entra agora» (os QR ficam usados) ou recebe o QR para entrar depois (no ecrã, por WhatsApp, impresso ou por email). Os ingressos ficam sem conta (`origem = PORTA`).
- **Bilhete por WhatsApp:** nova página pública `/bilhete/:codigo` com o QR. «Enviar por WhatsApp» em «Meus ingressos» e «Receber também no WhatsApp» após o pagamento abrem o WhatsApp com a ligação do bilhete. O email com o QR depois do pagamento já existia e passa a incluir a ligação do bilhete.
- Semente (`npm run bd:semente`): 6 espaços de exemplo, 3 influenciadores aprovados e 2 anúncios activos (ids fixos, não duplica ao repetir).
- «Cadastrar o meu espaço» e «Os meus espaços» em `/lugares` e no menu da conta.
- Migração `20261211120000_entrada_porta_e_espacos` (`Pedido.porta/emailComprador/contactoComprador`, `OrigemIngresso.PORTA`, tabela `Espaco`).

### Alterado
- `POST /api/ingressos/validar` aceita `eventoId` (recusa ingressos de outro evento) e códigos dentro de uma ligação.
- **Publicitar (novo serviço pago):** o organizador pode publicitar um evento sem vender ingressos na Billet. Preenche um formulário semelhante ao de «Criar evento», escolhe um pacote (**Site** 25 000 Kz / 7 dias; **Site + Redes** 60 000 Kz / 15 dias / 3 publicações; **Premium** 120 000 Kz / 30 dias / 8 publicações + destaque na página inicial) e paga por Multicaixa Express ou Referência. Depois de paga, a campanha fica em análise e, quando a administração a aprova, aparece em `/anuncios` (e na página inicial, no Premium). Preços, dias e comissão estão em `src/utilitarios/publicidade.ts`.
- **Influenciadores:** qualquer utilizador pode cadastrar-se em `/publicitar/influenciador` (perfil, redes, seguidores, cachê de referência); a administração aprova. O publicitador escolhe até 5 influenciadores aprovados e **negocia o cachê** com cada um (propostas e contrapropostas por turnos, com mensagens). Aceite o valor, o publicitador paga o cachê à Billet, que retém **15 % de comissão** e repassa o restante ao influenciador (registo em Administração → Publicidade → Repasses).
- Administração: novas secções «Publicidade» (campanhas, publicações nas redes, repasses) e «Influenciadores», com contadores de pendências.
- Migração `20261210150000_publicidade` (tabelas `Campanha`, `Influenciador`, `Proposta`, `MensagemProposta`, `PagamentoPublicidade`).
- Menu «Publicitar» no cabeçalho e no rodapé.
- **Formato e categoria por sessão:** cada sessão tem agora o seu formato (Presencial / Online / Híbrido) e a sua categoria, para eventos de vários dias em que, por exemplo, três dias são presenciais e um é online. O formulário «Criar evento» pede-os dentro de cada sessão (ao adicionar/duplicar uma sessão copiam-se os da anterior; em sessões online/híbridas o campo «local» pede a plataforma ou ligação). A página do evento, «Gerir evento», o detalhe do ingresso, a administração e os relatórios (PDF, Excel, CSV) mostram a categoria e o formato de cada sessão.
- Um evento aparece em todas as categorias das suas sessões (listas e contagens em `/categorias`), contado uma só vez em cada.
- Migração `20261210120000_formato_e_categoria_por_sessao`: as sessões já existentes herdam o formato e a categoria do evento.

### Alterado
- Cabeçalho (desktop): «Categorias», «Sobre a Billet» e «Vender Billet» aproximam-se do «Entrar / Registar»; o botão amarelo «Meu Carrinho» ficou mais largo para caber contagens grandes (ex.: 100) numa só linha.
- Página de login mais suave (cartão leve, título e botão verde mais finos).
- Página do evento: imagem em destaque maior e bloco de ingressos mais compacto; botões «Carrinho» e «Descartar» (antes «Adicionar no carrinho» e «Descartar a compra»).
- Relatórios: o botão «PDF (com logótipo)» passa a «PDF».
- `POST /api/eventos`: `categoria` e `formato` saem do nível do evento e passam a ser obrigatórios em cada item de `sessoes`.
- `Evento.formato` e `Evento.categoriaId` passam a ser um *resumo* (formato comum a todas as sessões, ou «Híbrido» se forem diferentes; categoria da primeira sessão).

### Corrigido
- Cores diferentes no telemóvel: o site declara agora `color-scheme: only light` (CSS e `<meta name="color-scheme">`), para o modo escuro automático dos navegadores móveis (Chrome/Samsung Internet) não alterar o amarelo, o branco e os cinzas do design.

## [0.7.0] — 2026-12-08

### Adicionado
- **Eventos com várias sessões:** cada evento tem uma ou mais sessões (data, hora de início/fim e local próprios). Novo modelo `SessaoEvento`; `Evento.dataInicio/dataFim/horario/local` passam a ser o *resumo* calculado (`src/utilitarios/sessoes.ts`). Formulário «Criar evento» com sessões (adicionar, duplicar para o dia seguinte, remover); página do evento e «Gerir evento» listam as sessões.
- **Tipos de ingresso personalizados:** nome livre (sugestões: Normal, VIP, Camarote, Bancada, Frente, Pista, Estudante, Criança), descrição opcional, preço, lugares e **máximo por compra** por tipo; até 20 tipos por evento (antes 6).
- **Relatórios PDF e Excel** (`GET /api/gestao/eventos/:id/relatorio?formato=pdf|xlsx|csv`), no modelo da Billet: logótipo, evento, organização, sessões, período de venda, tabela por tipo, totais, receita por método (Referência / Multicaixa Express / Oferta / Total efectivo), rodapé e numeração de páginas. Gerados **sem dependências novas** (`src/servidor/relatorios/`).
- Migração `20261208120000_sessoes_e_tipos_flexiveis` (inclui preenchimento das sessões dos eventos já existentes).

### Alterado
- Cabeçalho mais leve: logótipo, menu («Sobre Billet» e «Vender Billet» numa só linha) e botão «Meu Carrinho» mais pequenos.
- Rodapé: letra menor e cor cinza suave; logótipo menor.
- Página «Vender»: cartões «Criar evento» / «Gerir evento» mais pequenos. «Gerir evento»: letras, pílulas e botões menores.
- `POST /api/eventos`: o corpo passa a levar `sessoes: [{ data, horaInicio, horaFim, local }]` em vez de `local/dataInicio/dataFim/horaInicio/horaFim`.
- O limite de compra por tipo deixou de ser fixo (10) e passa a ser `TipoIngresso.limiteCompra`.

## [0.6.0]

### Alterado
- Design totalmente alinhado ao PDF BILLET (11 slides): cabeçalho, rodapé, início, categorias, sobre, vender, criar/gerir evento, evento e estados de pagamento.
- Logótipo oficial (azul/branco) através do componente `Logo`.
- Imagens do PDF (hero, categorias, eventos demo) em `public/imagens/`.
- Campo de data do formulário "Criar evento" com painel; separadores/pílulas e coordenadas bancárias conforme o design.
- CSS global reescrito e responsivo (1280/1100/860/560 px).

### Corrigido
- Erro de tipos em `servicos/pagamentos.ts` que impedia o build no Vercel.

### Adicionado
- `directUrl`/`DIRECT_URL` no Prisma (migrações com Neon).
- Documentação completa em `docs/`, `CONTRIBUTING.md`, CI (`.github/workflows/ci.yml`) e modelo de PR.

### Removido
- Variável `HEROI_IMAGEM_URL` (o fundo do herói são agora as duas fotos do PDF).
