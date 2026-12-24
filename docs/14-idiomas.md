# Idiomas

| Código | Idioma | Como se obtêm os textos |
|---|---|---|
| `pt-AO` (padrão) | Português de Angola | O próprio texto escrito no código |
| `pt-PT` | Português de Portugal | Regras em `src/i18n/portugal.ts`, com excepções em `ptPT` nos dicionários |
| `en` | Inglês | `src/i18n/dicionarios/` |

## Acrescentar um texto novo

1. Escreva-o em português de Angola dentro de `t(...)`:
   - componente de cliente: `const t = useT();`
   - página de servidor: `const { idioma } = await params; const t = tradutor(idioma);`
2. Junte a tradução em `src/i18n/dicionarios/aplicacao.ts`. Variáveis escrevem-se `{nome}`.
3. `npm run test:unitarios` avisa se faltar o inglês em algum `t('…')`.

Mensagens de erro do servidor e textos de emails escrevem-se como antes, sem `t()`; só precisam da entrada no dicionário (o teste não as verifica).

## Como funciona

- `src/middleware.ts` lê o cookie `billet_idioma` e serve a versão em cache desse idioma; o endereço não muda.
- Sem cookie, o site abre em português de Angola (não depende do idioma do navegador).
- Se colocar uma CDN própria à frente do site (fora do Vercel), a chave de cache das páginas tem de incluir o cookie `billet_idioma`.
- Conteúdo escrito por utilizadores (títulos e descrições de eventos, espaços, perfis) não é traduzido.
- Para acrescentar um idioma: `src/i18n/config.ts`, um dicionário e os meses em `src/utilitarios/formatar.ts`.
