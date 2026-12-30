# Fase 7 — lançamento

Os eventos de semente **não foram removidos**. A página **Administração → Lançamento** mostra o que falta, lendo a configuração do ambiente onde está aberta (abra-a no site de produção).

## Antes de publicar

- ☐ A página «Lançamento» sem verificações em falta.
- ☐ Fornecedor de pagamentos real integrado (ver `17-fase-2.md`). Hoje só existe o simulado.
- ☐ Páginas legais revistas; só depois `NEXT_PUBLIC_TERMOS_REVISTOS=true`.
- ☐ `SUPORTE_RESPONSAVEL` com o nome de quem responde ao apoio.
- ☐ Contas de demonstração com palavra-passe nova (ou desactivadas).

### Eventos de demonstração

Enquanto os pagamentos forem simulados não há cobranças. **Antes de ligar pagamentos reais**, arquive-os (Administração → Eventos → Publicados → Arquivar) ou alguém pode pagar um ingresso de um evento que não existe. Arquivar não apaga: podem ser republicados.

## Ensaio com dinheiro verdadeiro

Faça-o com um evento seu, de valor baixo, e anote o resultado de cada passo.

- ☐ Criar o evento e aprová-lo.
- ☐ Comprar por Multicaixa Express e, noutra compra, por Referência.
- ☐ Receber o email com o código QR.
- ☐ Validar a entrada no telemóvel; a segunda leitura é recusada.
- ☐ Anular um ingresso com reembolso, devolver o dinheiro e marcar como reembolsado.
- ☐ Fazer o repasse ao organizador e registar o comprovativo.

## Telemóveis

Os testes automáticos (`npm run test:e2e`) fazem o percurso em ecrãs de computador, Android e iPhone e abrem as páginas públicas em pt-AO, pt-PT e inglês. São emulações: falta confirmar em aparelhos verdadeiros.

- ☐ Android (Chrome) e iPhone (Safari), nos três idiomas.
- ☐ Câmara no leitor de entradas, nos dois.
- ☐ Partilha de um evento no WhatsApp mostra imagem e título.

## Evento piloto

1. Vercel → `ORGANIZADORES_PILOTO=email-do-organizador@exemplo.ao` e voltar a implantar. Só essa conta e os administradores criam eventos.
2. Escolha um evento pequeno, com um organizador de confiança.
3. Depois de tudo corrigido, apague a variável e volte a implantar.

### No dia do evento

- Antes de abrir as portas: cópia de segurança (GitHub → Actions → «Run workflow»), `/api/saude` a responder 200, telemóveis carregados e com a câmara autorizada.
- Durante: veja **Administração → Lançamento** de hora a hora (emails falhados, pagamentos por reconciliar, reembolsos).
- Se o leitor falhar: digitar o código `BLT-…` à mão.
- Se as vendas tiverem um problema grave: «Gerir o evento» → «Encerrar as vendas». Não apague nada.
- Depois: rever os alertas de erro, os emails falhados e o repasse.

### Voltar atrás

Vercel → **Deployments** → escolher a versão anterior → **Promote to Production**. As migrações desta versão só acrescentam tabelas e colunas; não reponha a base de dados sem necessidade.
