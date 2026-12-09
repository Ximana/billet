# 09 — Testes e qualidade

## Pilha

Vitest (unitários + integração), TypeScript estrito, ESLint (`next lint`), CI no GitHub Actions.

## Executar

```bash
docker compose up -d        # precisa da BD de testes (porta 5433)
npm run tipos
npm run lint
npm test                    # tudo
npm run test:unitarios      # rápidos, sem BD
npm run test:integracao     # BD real
npm run test:observar       # watch
```

## Testes de integração

- Usam **PostgreSQL real** em `DATABASE_URL_TESTE`. `testes/globalSetup.ts` valida que o nome contém "teste", recria o esquema com `prisma db push --force-reset` (com `DATABASE_URL` e `DIRECT_URL` apontados para essa BD). Os testes de integração validam o esquema, **não** os ficheiros de migração: confira o `migration.sql` à mão.
- **A BD de testes é apagada em cada execução.** Nunca aponte para dados reais.
- Fábricas e ajudas em `testes/ajuda/` (`fabricas.ts`, `bd.ts`, `emails.ts`…).
- Cobrem: eventos, pedidos, pagamentos (incl. expiração e reembolso), webhook, ingressos, utilizadores, administração, fila de emails.

## O que testar em cada alteração

| Alteração | Teste esperado |
|---|---|
| Regra de negócio em `servicos/` | Integração |
| Função pura (formatar, validar, paginação) | Unitário |
| Nova rota | Integração (permissões + erro + sucesso) |
| Bug corrigido | Teste que falha antes e passa depois |
| CSS/aspecto | Verificação manual (checklist abaixo) |

## Integração contínua

`.github/workflows/ci.yml` corre em cada push para `main` e cada PR: instala, `tipos`, `lint`, `test` com um PostgreSQL de serviço. **PR só entra com CI verde.** Recomenda-se proteger o ramo `main` (GitHub → Settings → Branches → exigir PR + CI).

## Verificação manual de interface

Antes de fechar um PR visual, em 1440, 1024, 768 e 390 px: cabeçalho/menu móvel, rodapé, hero, grelha de eventos, formulário de criar evento, compra e os 3 estados do pagamento. Compare com o PDF (doc 05).

## Limitações conhecidas

Não há testes E2E de interface nem de carga (doc 13). O pipeline de CI foi definido mas deve ser validado no primeiro push.
