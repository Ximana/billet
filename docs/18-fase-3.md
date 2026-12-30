# 18 — Fase 3: funcionalidades em falta

## Feito

- Editar evento (`/vender/gerir/:id/editar`) e cancelar evento, com anulação dos ingressos, aviso por email e reembolsos a tratar.
- Ingressos: transferir para outra conta (código novo), anular (administração), pedir reembolso após mudança de data ou local.
- Entrada por dia de sessão; fora do dia só com confirmação explícita no leitor.
- A minha conta (`/conta`): dados, email, palavra-passe, histórico de pedidos, exportar dados e eliminar conta.
- Administração: categorias, anulação de ingressos, eventos em destaque, registo de acções e paginação das listas.
- Alterar nome, descrição ou imagem de um lugar ou influenciador volta a pedir aprovação.

## Regras assumidas (confirmar)

| Regra | Assumido |
|---|---|
| Entradas | uma por dia de sessão do evento |
| Edições que pedem aprovação (evento publicado) | título, sessões, nomes e preços dos ingressos |
| Imagens do evento | aplicadas de imediato |
| Direito a reembolso pelo comprador | só após mudança de data ou local |
| Lista de reembolsos | limitada a 500, sem paginação |

O reembolso em si continua a ser feito junto do fornecedor de pagamentos e marcado na administração. Mudar o IBAN num evento obriga a confirmar de novo a identidade do organizador.

## Publicar

Há uma migração (`20261226120000_funcionalidades`). Aplicar **primeiro** na base de produção (`npm run bd:implantar` com as ligações do Neon) e só depois enviar para a `main`. As migrações das fases anteriores são aplicadas pelo mesmo comando, pela ordem certa.

## Por verificar no site real

Carregamento de imagens no Cloudinary, entrega de emails e leitura de QR com a câmara de um telemóvel.
