# 05 — Design system

O design oficial é o PDF **BILLET.pdf** (11 slides, base **1440 px**). O site foi construído para o reproduzir fielmente. Qualquer alteração visual deve partir do PDF; se o PDF mudar, actualize este documento e o CSS.

## Tokens (em `src/app/globals.css`, `:root`)

| Variável | Valor | Uso |
|---|---|---|
| `--amarelo` | `#fecb02` | Destaque, botões principais, sublinhado do menu activo |
| `--verde` | `#077641` | Acções positivas, preços, confirmações |
| `--verde-claro` | `#7ed957` | Realces |
| `--vermelho` | `#cc0000` | Erros, recusas |
| `--rosa` | `#ff073a` | Ícones favorito/alertas |
| `--cinza` | `#a6a6a6` | Texto secundário, bordas |
| `--preto`, `--branco`, `--texto`, `--texto-suave` | `#000`, `#fff`, `#1b1d22`, `#4a4d57` | Base, texto |
| `--raio` | `20px` | Raio padrão dos cartões |
| `--superficie` | `#f4f4f4` | Fundos de cartões/campos |
| `--slate` | `#3a3f47` | Texto de apoio |

**Use sempre as variáveis**, nunca valores hexadecimais soltos.

**Modo claro obrigatório.** O design só existe em modo claro. `:root { color-scheme: only light }` e `viewport.colorScheme = 'only light'` (em `layout.tsx`) impedem o escurecimento automático de telemóveis; não os remova. Se algum dia houver tema escuro, terá de ser desenhado de propósito.

## Tipografia

- **Poppins** (pesos 300/400/500/600/700, variável CSS `--fonte`), carregada com `next/font` em `src/app/layout.tsx`.
- Tamanhos em `rem` sobre a base normal do browser (1 rem = 16 px; **não** há `html { font-size }` personalizado). Os valores foram calibrados por comparação visual com as páginas do PDF; ao ajustar um tamanho, compare com o slide em vez de converter px → rem.

## Escala e responsividade

- Largura máxima do conteúdo: `--largura: 1600px`. Desktop comparado com o PDF a 1440×810. Quebras em `@media`: **1280, 1100, 860, 560 px**.
- Valores fixos em `rem` no desktop; abaixo de 860 px os grids passam a coluna única.
- Verifique sempre 1440, 1024, 768 e 390 px antes de fechar um PR visual.

## Logótipo

- Ficheiros: `public/imagens/logo-azul.png` (fundos claros) e `logo-branco.png` (fundos escuros: cabeçalho preto e rodapé).
- Use o componente `src/componentes/ui/Logo.tsx` (`<Logo cor="branco" />`). **Não** redesenhe nem redimensione o PNG; proporção 773×224.

## Imagens

| Pasta | Conteúdo | Origem |
|---|---|---|
| `public/imagens/heroi-esquerda.jpg`, `heroi-direita.jpg` | Fotos do herói da página inicial | Extraídas do PDF (slide 2) |
| `public/imagens/categorias/<slug>.jpg` | 11 imagens das categorias | PDF (slide 3) |
| `public/imagens/eventos/*.jpg` | 6 eventos de demonstração | PDF (slides 2 e 8) |

Substituir uma imagem: guarde com **o mesmo nome e formato** (JPG, ≥ 1600 px de largura no herói), faça commit e push. Imagens de eventos reais não ficam no repositório: vão para o Cloudinary pelo formulário "Criar evento".

## Mapa PDF → páginas do site

| Slide | Página | Ficheiro principal |
|---|---|---|
| 2 | Início | `src/app/page.tsx` |
| 3 | Categorias | `src/app/categorias/` |
| 4 | Sobre | `src/app/sobre/page.tsx` |
| 5 | Vender | `src/app/vender/page.tsx` |
| 6 | Criar evento | `src/app/vender/criar/` + `componentes/eventos/FormularioCriarEvento.tsx` |
| 7 | Gerir evento | `src/app/vender/gerir/` + `componentes/eventos/PainelGestao.tsx` |
| 8 | Evento | `src/app/evento/[id]/` + `CartazEvento.tsx`, `CompraIngressos.tsx` |
| 9–11 | Pagamento (método, a pagar, confirmado) | `src/app/pagamento/` + `componentes/pagamento/FluxoPagamento.tsx` |

## Componentes de UI reutilizáveis (`src/componentes/ui`)

`Logo`, `BarraPesquisa`, `Esqueletos`, `Gaveta`, `Icones`, `ImagemCloudinary`, `Modal`, `Paginacao`, `SeletorQuantidade`. Antes de criar um novo, procure aqui.

## Convenções de CSS

- Um único ficheiro `globals.css`, organizado por secções (cabeçalho, rodapé, início, categorias, sobre, vender, formulário, evento, pagamento, gestão, responsivo).
- Nomes **BEM** (`cartao-evento__comprar`, `heroi__titulo`, `pagamento--a-pagar`).
- Não use estilos inline excepto valores dinâmicos (ex.: gradiente de categoria).
- Acessibilidade: mantenha `alt`, `aria-label` nos botões de ícone, contraste suficiente, foco visível.

## Desvios conhecidos do PDF

Verificado por comparação a 1440×810 em harness estático. Pequenas diferenças de renderização de fonte e de espaçamento sub-pixel são esperadas. O **build real do Next não foi comparado automaticamente**: após o primeiro deploy, compare cada página com o PDF.
