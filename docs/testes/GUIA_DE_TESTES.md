# Billet — guia de testes por fases

Use com `ACESSOS_DE_TESTE.md`. Faça as fases por ordem: as últimas cancelam e alteram dados. Marque `☑` no que passar e anote o que falhar na tabela do fim.

Para ter várias contas abertas ao mesmo tempo, use janelas normais, privadas e outro navegador.

---

## Fase 0 — Preparar (15 minutos)

1. PostgreSQL a correr: `sudo systemctl status postgresql`
2. No `.env`, confirme:
   - `DATABASE_URL` e `DIRECT_URL` apontam para `localhost`;
   - `SESSAO_SEGREDO` com 32 caracteres ou mais;
   - `PAGAMENTOS_FORNECEDOR="simulado"` e `APP_URL="http://localhost:3000"`;
   - `ADMIN_DOIS_FACTORES="false"` (sem email, não receberia o código).
3. `npm ci && npm run bd:implantar && npm run dados:teste && npm run dev`

- ☐ O site abre em <http://localhost:3000> sem erros no terminal.
- ☐ Entra com `admin@billet.test`.
- ☐ <http://localhost:3000/api/saude> responde (antes de correr a manutenção diz `"manutencao":"nunca"`, é normal).

**Tarefas agendadas.** Online correm sozinhas; em local corra quando o guia pedir:

```bash
curl -H "Authorization: Bearer $(grep '^CRON_SEGREDO' .env | cut -d'"' -f2)" http://localhost:3000/api/internos/manutencao
```

- ☐ Responde sem erro e `/api/saude` passa a `"ok":true`.

---

## Fase 1 — Visitante, sem conta

- ☐ Página inicial: destaques, próximos eventos e anúncios aparecem.
- ☐ Categorias: abrir «Concertos»; a Noite de Semba está lá.
- ☐ Pesquisa: procurar `semba`, `SEMBA` e `benguela` (sem diferença entre maiúsculas e acentos).
- ☐ Página de um evento: datas, preços, organizador e local correctos.
- ☐ Favoritos: marcar um evento, recarregar, continua marcado.
- ☐ Carrinho: juntar ingressos sem sessão; ao pagar pede para entrar e o carrinho mantém-se.
- ☐ Idioma no cabeçalho: Português (Angola), Português (Portugal) e inglês. O endereço muda para `/pt-PT/…` e `/en/…`.
- ☐ Sobre, Perguntas frequentes, Contacto (enviar uma mensagem e vê-la em `npm run emails`).
- ☐ Ligações do rodapé: termos, privacidade e reembolsos.
- ☐ Um endereço inexistente (`/abc`) mostra a página de «não encontrado».

---

## Fase 2 — Contas

**Registo**
- ☐ Criar conta nova em `/registar` sem aceitar os termos: é recusada.
- ☐ Criar aceitando os termos; correr `npm run emails` e abrir a ligação de confirmação.
- ☐ Registar o mesmo email outra vez: é recusado.

**Sessão**
- ☐ Com `novo@cliente.test`, abrir `/vender/criar`: pede para confirmar o email.
- ☐ Palavra-passe errada: mensagem de erro. Após 8 erros seguidos, bloqueia durante 15 minutos (faça com uma conta que não vá usar já).
- ☐ «Esqueci a palavra-passe» → `npm run emails` → definir nova → entrar. (`npm run dados:teste` repõe a original.)

**A minha conta** (`/conta`, com a conta que registou)
- ☐ Mudar nome, telefone e idioma.
- ☐ Mudar a palavra-passe.
- ☐ Mudar o email e confirmar pela ligação.
- ☐ «Descarregar os meus dados».
- ☐ «Eliminar conta».

---

## Fase 3 — Organizador e aprovação de eventos

Entre com `geral@mwangope.test`.

**Criar** (menu **Vender Billet → Criar evento**)
- ☐ Submeter vazio: mostra o que falta.
- ☐ Criar um evento com duas sessões, dois tipos de ingresso, imagem principal e galeria. Fica «em análise» e não aparece no site.
- ☐ Tentar um IBAN errado e uma data passada: são recusados.

**Aprovar** (conta de administrador → Administração → Eventos)
- ☐ Aprovar o «Festival por Aprovar»: passa a aparecer no site.
- ☐ Recusar o evento que criou, com motivo. O organizador vê o motivo e recebe email.
- ☐ Voltar a aprová-lo em «Recusados».

**Gerir** (menu da conta → **Gerir eventos**)
- ☐ Vê totais vendidos e previsão.
- ☐ «Editar evento»: mudar só a descrição é imediato.
- ☐ Mudar o preço: fica a aguardar aprovação; o administrador aprova em «Alterações por aprovar».
- ☐ «Encerrar as vendas»: o site deixa de vender; «Reabrir» volta a vender.
- ☐ «Oferecer ingresso» para `ana@cliente.test`: aparece em «Meus ingressos» da Ana.
- ☐ Descarregar o relatório do evento (menu de relatório na página de gestão) e abrir o ficheiro.
- ☐ Entrar com `geral@kianda.test` e abrir `/vender/gerir/teste-workshop-online` (é da Mwangope): não deve ter acesso.

---

## Fase 4 — Compra, pagamento e ingressos

Entre com `bruno@cliente.test`.

**Express**
- ☐ Noite de Semba: 2 ingressos Normal → Pagar → `923456789` → aceitar termos → «Pagamento confirmado».
- ☐ Repetir com `923000000`: pagamento recusado, nada é cobrado e pode «Tentar novamente».

**Referência**
- ☐ Escolher «Referência»: aparecem entidade e referência; confirma em cerca de 20 segundos.

**Limites**
- ☐ VIP: não deixa passar de 4. Estudante (Summit): não passa de 2.
- ☐ «Lugar limitado»: compre os 3; com a Ana já não há lugares.
- ☐ Corrida gratuita: 2 inscrições sem pagamento; uma terceira é recusada.

**Ingressos** (menu → Meus ingressos)
- ☐ Cada ingresso tem código `BLT-…` e QR.
- ☐ «Guardar e partilhar»: imagem e WhatsApp.
- ☐ O email da compra aparece em `npm run emails`.
- ☐ Com a Ana, transferir `BLT-TESTE00002` para `bruno@cliente.test`: o código muda, a Ana deixa de o ter e o Bruno passa a ter.

**Reserva abandonada**
- ☐ Comece uma compra e não pague. Passados 10 minutos, corra a manutenção: os lugares voltam a ficar disponíveis.

---

## Fase 5 — Entrada no evento e venda à porta

Entre com `geral@kianda.test` → Gerir eventos → Noite de Semba → **Entrada**.

- ☐ Escrever `BLT-TESTE00001` → «Validar»: entrada autorizada.
- ☐ Validar outra vez: «Já utilizado».
- ☐ `BLT-NAOEXISTE0`: inválido.
- ☐ `BLT-TESTE00003` (é do Summit): recusado neste evento.
- ☐ O contador de entradas actualiza-se.
- ☐ «Abrir leitor de QR»: ler com a câmara do computador o QR aberto no telemóvel.
- ☐ Com `geral@benguelanegocios.test`, na entrada do Summit, validar `BLT-TESTE00003`: avisa que hoje não é dia do evento e permite «Autorizar mesmo assim (fica registado)». **Não autorize** se quiser usar este ingresso na Fase 7.

**Comprar na porta** (Gerir → «Comprar na porta», Noite de Semba)
- ☐ Vender 2 ingressos, pagar com `923456789` e «Entrar agora».

> A câmara do telemóvel só funciona em HTTPS. Para a testar no telemóvel, use o site publicado.

---

## Fase 6 — Administração

Entre com `admin@billet.test`.

- ☐ **Resumo:** receita, ingressos e pendentes batem certo com o que fez.
- ☐ **Utilizadores:** pesquisar; dar e retirar o papel de administrador ao Bruno.
- ☐ **Categorias:** criar, mudar o nome, reordenar e apagar uma categoria sem eventos.
- ☐ **Eventos → Publicados:** «Destacar» e «Tirar destaque»; «Arquivar» e «Republicar» o Workshop.
- ☐ **Ingressos:** anular um ingresso comprado na Fase 4 com «reembolsar»; o código deixa de ser aceite à porta.
- ☐ **Reembolsos:** o valor aparece; «Marcar reembolsado».
- ☐ **Repasses:** Feira de Sabores (12 000 Kz, comissão 1 200, a transferir 10 800) → «Registar transferência» com um número de comprovativo. A Kianda recebe email.
- ☐ Um organizador por verificar (Mwangope) só pode receber repasse depois de «Confirmar identidade».
- ☐ **Registo:** as acções que fez aparecem.
- ☐ **Emails:** a lista mostra os emails e o botão de reenviar (sem servidor de email voltam a falhar).
- ☐ **Lançamento:** em local é normal haver verificações em falta.
- ☐ Com uma conta normal, abrir `/administracao`: «não encontrado».

---

## Fase 7 — Alterações, cancelamentos e reembolsos

1. Com `geral@benguelanegocios.test`: Editar o Summit e mudar o **local** ou as **datas**.
2. Com o administrador: aprovar em «Alterações por aprovar».
- ☐ O Bruno recebe email «Alteração de data ou local».
- ☐ Em «Meus ingressos», o Bruno vê «Pedir reembolso». Peça o reembolso.
- ☐ O administrador vê-o em Reembolsos e marca-o como feito.
3. Ainda na Benguela: «Cancelar evento», com motivo.
- ☐ O evento sai do site, os ingressos ficam anulados, os compradores recebem email e os valores pagos aparecem em Reembolsos.

> `npm run dados:teste` não desfaz o cancelamento, e volta a pôr as datas originais nos outros eventos de teste.

---

## Fase 8 — Publicidade e influenciadores

- ☐ Administrador → **Influenciadores:** aprovar a Lia; suspender e voltar a aprovar.
- ☐ Administrador → **Publicidade:** «Aprovar e activar» a «Gala Mwangope». Aparece em «Eventos publicitados».
- ☐ DJ Kalunga (`/publicitar/influenciador`): «Propor outro valor» (ex.: 70 000).
- ☐ Mwangope (`/publicitar/campanhas`): abrir a campanha, ver a proposta e aceitar.
- ☐ Mwangope paga o cachê com `923456789`.
- ☐ Administrador: marcar o cachê como repassado (Publicidade → Repasses). Comissão da Billet: 15 %.
- ☐ Criar uma campanha nova com cada pacote (Site 25 000, Site + Redes 60 000, Premium 120 000), pagar, e **recusar** uma: o valor fica a reembolsar.
- ☐ Registar uma conta nova como influenciador e acompanhar a aprovação.

---

## Fase 9 — Lugares para evento

- ☐ `/lugares`: filtrar por província (Benguela) e por tipo.
- ☐ Administrador → **Lugares:** aprovar o «Terraço Mwangope».
- ☐ Ana: abrir um lugar e enviar um pedido; o proprietário recebe o email (`npm run emails`).
- ☐ Mwangope → Os meus espaços: cadastrar um novo, editar, arquivar e reactivar.
- ☐ Mudar o nome ou a imagem de um lugar publicado: volta a pedir aprovação.

---

## Fase 10 — Telemóvel, idiomas e acessibilidade

No navegador, `F12` → modo de dispositivo (ou um telemóvel com o site publicado).

- ☐ A 360 px de largura não há deslocação horizontal; o menu abre e fecha.
- ☐ Comprar e validar uma entrada em ecrã pequeno.
- ☐ Percorrer em inglês: não ficam textos em português (excepto nomes e descrições escritos pelos organizadores).
- ☐ Só com o teclado (`Tab`, `Enter`): entrar e comprar, sempre vendo onde está o foco.

---

## Fase 11 — Testes automáticos

**Unitários e de integração** (apagam a base de *testes*, nunca a sua)

```bash
sudo -u postgres createdb -O billet billet_teste      # só a primeira vez
# no .env: DATABASE_URL_TESTE="postgresql://billet:billet@localhost:5432/billet_teste?schema=public"
npm test
```

**No navegador** (computador, Android e iPhone emulados; usa a sua base local e cria contas `@e2e.teste`)

```bash
npx playwright install chromium     # só a primeira vez
npm run build && npm run test:e2e
```

**Carga** (muitos compradores, poucos lugares)

```bash
PERMITIR_PAGAMENTOS_SIMULADOS=true npm start          # depois de npm run build
npm run carga -- 200 50                               # noutro terminal
```

- ☐ Os três terminam sem falhas.

---

## Fase 12 — No site publicado

Depois de tudo passar em local. Crie o administrador com `criar-admin` (ver o documento de acessos); **não** use as contas de teste.

- ☐ Registo com o seu email real: a confirmação chega à caixa de entrada.
- ☐ Carregar imagens num evento (Cloudinary).
- ☐ Ler um QR com a câmara do telemóvel (Android e iPhone).
- ☐ Partilhar um evento no WhatsApp: mostra imagem e título.
- ☐ Administração → Lançamento: resolver o que estiver em falta (ver `../22-lancamento.md`).

O que **não** é possível testar ainda: pagamentos com dinheiro verdadeiro (falta contratar o fornecedor) e facturação.

---

## Registo de problemas

| Nº | Fase | O que fiz | O que esperava | O que aconteceu | Gravidade |
|---|---|---|---|---|---|
| 1 | | | | | |
| 2 | | | | | |

Para cada problema, junte uma captura do ecrã e as últimas linhas do terminal onde corre `npm run dev`. Envie-me essa informação para eu corrigir.
