# Registo de alterações

Formato: [Keep a Changelog](https://keepachangelog.com/pt-BR/). Versões em `package.json`. Actualize a secção **Não lançado** em cada PR.

## [Não lançado]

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
