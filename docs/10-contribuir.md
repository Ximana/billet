# 10 — Contribuir

Resumo também em [`CONTRIBUTING.md`](../CONTRIBUTING.md).

## Ramos

- `main`: sempre implantável; é o que está em produção. Protegido: só entra por PR com CI verde.
- Trabalho: `funcionalidade/<nome>`, `correccao/<nome>`, `docs/<nome>`, `infra/<nome>`.
- Cada PR: uma preocupação, pequeno, revisível.

## Commits (Conventional Commits, em português)

```
feat: adicionar filtro por data na pesquisa
fix: corrigir arredondamento do total do pedido
style: alinhar rodapé ao design do PDF
refactor: extrair validação de telemóvel
docs: documentar rotas de gestão
test: cobrir reembolso após expiração
chore: actualizar dependências
db: adicionar coluna X (inclui migração)
```

Mensagem no imperativo/infinitivo, até ~72 caracteres no título; corpo explica o **porquê**.

## Pull request

Use o modelo `.github/pull_request_template.md`. Antes de pedir revisão:

- [ ] `npm run tipos`, `npm run lint`, `npm test` verdes
- [ ] Migração incluída se mudou o esquema (doc 07-A)
- [ ] `.env.example` + doc 08 se há variáveis novas
- [ ] Docs 04/05/03 actualizados se mudou API/design/BD
- [ ] `CHANGELOG.md` actualizado
- [ ] Capturas de ecrã (desktop + telemóvel) em alterações visuais

## Revisão — o que o revisor verifica

1. Respeita as camadas (doc 02): sem Prisma em rotas/páginas; `server-only` no servidor.
2. Validação zod + guarda de sessão/papel + `limitar` em rotas públicas.
3. Dinheiro em inteiros; sem `float`.
4. Sem segredos/`console.log` de dados pessoais.
5. Migração segura (doc 03) e consultas com índice.
6. Testes proporcionais ao risco.
7. Acessibilidade e conformidade com o design (doc 05).

## Estilo de código

- TypeScript estrito; evite `any` e `as` para silenciar erros (foi a causa do erro de build em `pagamentos.ts`: prefira tipos explícitos).
- Nomes em português; ficheiros de componentes em PascalCase; serviços/utilitários em minúsculas.
- Componentes de servidor por omissão; `'use client'` só quando necessário (estado, eventos).
- Mensagens ao utilizador em português de Angola, claras e curtas.

## Integrar um novo programador

1. Dar acesso ao GitHub (papel *Write*), Vercel (*Member*), Neon (leitura, se necessário). Segredos de produção **não** se partilham por chat: use um gestor de segredos.
2. Pedir que siga o doc 01 e corra os testes.
3. Primeira tarefa sugerida: um `docs:` ou `fix:` pequeno, para passar o fluxo completo (PR → CI → pré-visualização → merge).
4. Ler docs 02, 07 e 10.
