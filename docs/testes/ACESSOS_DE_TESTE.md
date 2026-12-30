# Billet — dados de acesso para testes

> **Só para o seu computador.** Estas palavras-passe estão escritas no projecto, por isso nunca as use online. O comando que cria estas contas recusa bases de dados que não sejam locais.

## 1. Criar os dados

Com o PostgreSQL a correr e o `.env` preenchido (ver a Fase 0 do guia):

```bash
npm run bd:implantar
npm run dados:teste
npm run dev
```

Site: <http://localhost:3000> · Entrar: <http://localhost:3000/entrar> · Administração: <http://localhost:3000/administracao>

Pode voltar a correr `npm run dados:teste` em qualquer dia: repõe as palavras-passe e põe as datas dos eventos de teste em relação a «hoje», sem apagar compras nem entradas.

## 2. Administrador

| Email | Palavra-passe |
|---|---|
| `admin@billet.test` | `Admin#Billet2027` |

## 3. Empresas (organizadoras)

Palavra-passe de todas: `Teste#Billet2027`

| Empresa | Email | Telefone | Identidade | Tem |
|---|---|---|---|---|
| Kianda Eventos, Lda | `geral@kianda.test` | 923000002 | verificada | Noite de Semba (hoje), Feira de Sabores (terminada), Salão Kianda |
| Mwangope Produções, Lda | `geral@mwangope.test` | 923000003 | **por verificar** | Corrida gratuita, Workshop online, Festival por aprovar, Terraço por aprovar, campanha de publicidade |
| Benguela Negócios, SA | `geral@benguelanegocios.test` | 923000004 | verificada | Summit de 3 dias, Auditório Praia Morena |

## 4. Clientes e influenciadores

Palavra-passe de todos: `Teste#Billet2027`

| Pessoa | Email | Para testar |
|---|---|---|
| Ana Domingos | `ana@cliente.test` | tem ingressos para hoje e para a feira terminada |
| Bruno Manuel | `bruno@cliente.test` | tem 1 ingresso para o Summit |
| Carla Nova | `novo@cliente.test` | email **por confirmar**: não pode comprar nem criar eventos |
| DJ Kalunga | `dj.kalunga@influencer.test` | influenciador aprovado, com uma proposta por responder |
| Lia Fernandes | `lia@influencer.test` | influenciadora à espera de aprovação |

## 5. Eventos de teste

| Evento | Endereço (`/evento/…`) | Quando | Ingressos |
|---|---|---|---|
| Noite de Semba | `teste-noite-semba` | hoje, todo o dia | Normal 5 000 Kz (200) · VIP 15 000 Kz (50, máx. 4) |
| Summit de Negócios | `teste-summit-benguela` | daqui a 30 dias, 3 dias | Normal 30 000 · Estudante 10 000 (máx. 2) · Lugar limitado 50 000 (só 3 lugares) |
| Corrida Solidária | `teste-corrida-gratuita` | daqui a 10 dias | grátis (máx. 2 por conta) |
| Workshop Online | `teste-workshop-online` | daqui a 15 dias | 3 000 Kz |
| Festival por Aprovar | (não visível) | daqui a 45 dias | 8 000 Kz |
| Feira de Sabores | `teste-feira-terminada` | terminou há 3 dias | 3 vendidos a 4 000 Kz |

Os eventos de semente que já tinha continuam lá.

## 6. Códigos de ingressos já emitidos

| Código | Evento | De quem |
|---|---|---|
| `BLT-TESTE00001`, `BLT-TESTE00002` | Noite de Semba | Ana |
| `BLT-TESTE00003` | Summit | Bruno |
| `BLT-TESTE00004` a `06` | Feira (terminada) | Ana |

Um código usado ou transferido deixa de funcionar como antes.

## 7. Pagamentos simulados

| Método | O que escrever | Resultado |
|---|---|---|
| Multicaixa Express | `923456789` | confirmado em cerca de 8 segundos |
| Multicaixa Express | número terminado em `0000`, ex.: `923000000` | recusado |
| Referência | nada | confirmado em cerca de 20 segundos (entidade 11223) |

Nenhum dinheiro é cobrado. IBAN válido para formulários: `AO06000600000100037131174`.

## 8. Emails em local

Sem servidor de email, os emails ficam marcados como «falhado», mas o conteúdo é guardado:

```bash
npm run emails        # últimos 5, com as ligações para abrir
npm run emails -- 20
```

## 9. Administrador do site online

Os dados acima **não** servem para o site publicado. Para criar lá o administrador, no seu computador, com a ligação da base de produção (Neon) apenas nesse terminal:

```bash
DATABASE_URL="ligação-do-neon" DIRECT_URL="ligação-directa-do-neon" npx tsx scripts/conta.ts criar-admin o-seu-email@exemplo.com
```

A palavra-passe é pedida no terminal (mínimo 12 caracteres) e não fica escrita em lado nenhum.
