# Contribuir para o Billet

Obrigado por ajudar! Resumo; detalhes em [`docs/10-contribuir.md`](docs/10-contribuir.md).

1. **Prepare o ambiente:** [`docs/01-primeiros-passos.md`](docs/01-primeiros-passos.md).
2. **Ramo:** `funcionalidade/…`, `correccao/…`, `docs/…` a partir de `main`.
3. **Commits:** `feat:`, `fix:`, `style:`, `refactor:`, `docs:`, `test:`, `chore:`, `db:` (português, título ≤ 72 caracteres).
4. **Antes do PR:** `npm run tipos && npm run lint && npm test`.
5. **Esquema alterado?** Inclua a migração (`npm run bd:migrar -- --name …`) — [`docs/07`](docs/07-fluxo-de-actualizacao.md).
6. **Variáveis novas?** `.env.example` + [`docs/08`](docs/08-variaveis-de-ambiente.md).
7. **Mudou API/design/BD?** Actualize `docs/04`, `docs/05`, `docs/03`.
8. **CHANGELOG:** acrescente uma linha em «Não lançado».
9. Abra o PR com o modelo; só entra com **CI verde** e uma revisão.

Segurança: não abra *issues* públicas com vulnerabilidades nem partilhe segredos; contacte a equipa por canal privado.
