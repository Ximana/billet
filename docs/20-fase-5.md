# 20 — Fase 5: SEO, experiência e acessibilidade

## Feito

- `robots.txt`, `sitemap.xml`, ícones, manifesto e imagem de partilha (`public/og.png`). Ao partilhar um evento aparece o seu cartaz.
- Endereços inexistentes respondem 404. Para isso, o ecrã de carregamento passou a existir só nas páginas que precisam.
- Endereços por idioma: `/en/...` e `/pt-PT/...`, com `canonical` e `hreflang`. Sem prefixo é o idioma escolhido (português de Angola por omissão).
- Favoritos e carrinho acompanham a conta. Ao sair, são limpos do navegador.
- Acessibilidade: título principal nas páginas, contraste dos botões e do lema, ordem dos títulos, tabelas e filtros da administração.

## Medições (servidor local, telemóvel simulado em 4G lento)

| Página | LCP | CLS | Transferido |
|---|---|---|---|
| Início | 1,6 s | 0 | 291 KB |
| Evento | 0,7 s | 0 | 235 KB |
| Categorias | 1,4 s | 0 | 431 KB |
| Registar | 0,7 s | 0 (era 0,65) | 240 KB |

Servem para comparar, não substituem a medição do site publicado: correr o [PageSpeed Insights](https://pagespeed.web.dev/) depois de publicar.

## Por fazer à mão

- Testar com um leitor de ecrã (TalkBack no telemóvel). A verificação automática (axe) não encontra tudo.
- Pré-visualizar uma ligação de um evento no WhatsApp, já online.
- Submeter o `sitemap.xml` no Google Search Console.

## Publicar

- `APP_URL` tem de ser o endereço real do site na Vercel: o sitemap, o `robots.txt` e as partilhas usam-no.
- Migração `20261228120000_preferencias`: aplicar na base de produção antes de enviar para a `main`.
