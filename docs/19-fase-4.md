# 19 — Fase 4: legal e conteúdo

## Feito

- Páginas legais em `/legal/termos`, `/legal/privacidade`, `/legal/reembolsos`, `/legal/organizadores`, `/legal/influenciadores` e `/legal/espacos`, nos três idiomas. Os textos estão em `src/conteudo/`.
- Aceitação obrigatória no registo e na compra, gravada com a versão e a data (`Utilizador` e `Pedido`). Nos formulários de evento, influenciador e espaço há um aviso com a ligação às condições.
- `/contacto` com formulário e `/perguntas-frequentes`. O telefone falso do rodapé foi retirado.
- Textos corrigidos e traduções que faltavam.

## Antes de publicar (depende da empresa)

1. **Revisão jurídica.** Os textos são um rascunho baseado no que o sistema faz, não são aconselhamento jurídico. Depois de revistos, definir `NEXT_PUBLIC_TERMOS_REVISTOS=true`. Se o texto mudar, mudar `VERSAO_TERMOS` em `src/config/empresa.ts`.
2. **Dados da empresa**, nas variáveis da Vercel: `NEXT_PUBLIC_EMPRESA_NOME`, `NEXT_PUBLIC_EMPRESA_NIF`, `NEXT_PUBLIC_CONTACTO_TELEFONE`, `NEXT_PUBLIC_CONTACTO_EMAIL`, `NEXT_PUBLIC_CONTACTO_MORADA`. Voltar a publicar depois.
3. Confirmar que o email de contacto recebe mensagens.

Pontos a colocar ao jurista: prazo de reembolso, idade mínima, reembolso fora dos casos previstos, transferência de dados para fora de Angola (Lei n.º 22/11, registo junto da Agência de Protecção de Dados) e conservação dos registos de vendas.

## Imagens por confirmar

Confirmar que há direito de usar (segundo `public/imagens/LEIAME.md`, vieram do design em PDF):

- `heroi-esquerda.jpg`, `heroi-direita.jpg`
- as 11 fotografias em `categorias/`
- os 6 cartazes em `eventos/`, de eventos de demonstração

`npm run bd:semente` cria eventos, espaços e anúncios de demonstração: **não correr na base de produção** e apagar os que lá estejam.

## Publicar

Há uma migração (`20261227120000_termos`). Aplicar na base de produção antes de enviar para a `main`, como nas fases anteriores.
