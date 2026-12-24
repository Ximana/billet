# Documentação do Billet

Plataforma angolana de venda de ingressos: Next.js 15 (App Router) · React 19 · TypeScript · Prisma 6 · PostgreSQL.

Esta pasta é a **fonte única de verdade** do projecto. Quem entra na equipa lê por esta ordem.

## Para quem chega agora (primeiro dia)

1. [01 — Primeiros passos](01-primeiros-passos.md): instalar, arrancar, contas de demonstração.
2. [02 — Arquitectura](02-arquitectura.md): como o código está organizado e porquê.
3. [10 — Contribuir](10-contribuir.md): fluxo de trabalho com Git, commits e revisão.
4. [07 — Fluxo de actualização](07-fluxo-de-actualizacao.md): o que fazer a seguir a **cada** alteração.

## Índice completo

| # | Documento | Para quê |
|---|---|---|
| 01 | [Primeiros passos](01-primeiros-passos.md) | Ambiente local, scripts, contas demo |
| 02 | [Arquitectura](02-arquitectura.md) | Camadas, pastas, cache, fluxo de compra, decisões |
| 03 | [Base de dados](03-base-de-dados.md) | Modelos, estados, migrações |
| 04 | [API](04-api.md) | Rotas, permissões, erros, limites |
| 05 | [Design system](05-design-system.md) | Cores, tipografia, logótipo, imagens, mapa PDF → páginas |
| 06 | [Implantação no Vercel](06-implantacao-vercel.md) | Passo a passo completo: GitHub, Neon, Cloudinary, Brevo, cron, Vercel |
| 07 | [Fluxo de actualização](07-fluxo-de-actualizacao.md) | Depois de cada alteração: código, BD, variáveis, imagens, reverter |
| 08 | [Variáveis de ambiente](08-variaveis-de-ambiente.md) | Todas as variáveis, onde obter, valores por ambiente |
| 09 | [Testes e qualidade](09-testes-e-qualidade.md) | Vitest, CI, lista de verificação |
| 10 | [Contribuir](10-contribuir.md) | Git, ramos, commits, revisão de PR |
| 11 | [Operação e manutenção](11-operacao-e-manutencao.md) | Cron, logs, backups, segurança, resolução de problemas |
| 12 | [Pagamentos reais](12-pagamentos-reais.md) | Como ligar a EMIS/Multicaixa |
| 13 | [Roadmap e pendências](13-roadmap-e-pendencias.md) | O que falta e limites conhecidos |
| 14 | [Idiomas](14-idiomas.md) | Português (AO e PT) e inglês: como funciona e como acrescentar textos |
| 15 | [Publicar os idiomas online](15-publicar-idiomas-online.md) | Passo a passo para actualizar a Vercel e o Neon |

Ficheiros relacionados na raiz: [`README.md`](../README.md) · [`CHANGELOG.md`](../CHANGELOG.md) · [`CONTRIBUTING.md`](../CONTRIBUTING.md) · [`.env.example`](../.env.example).

## Convenções da documentação

- Escrita em português (Angola). Nomes de código também em português (`servidor`, `componentes`, `bd`).
- Comandos em blocos de código; `$` não é incluído, para copiar e colar.
- Quando alterar o comportamento, **actualize o documento correspondente no mesmo PR**.
