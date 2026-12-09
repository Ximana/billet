# 11 — Operação e manutenção

## O que corre em produção

| Componente | Onde ver |
|---|---|
| Aplicação | Vercel → Project → **Logs** e **Deployments** |
| Base de dados | Neon → Monitoring / SQL Editor |
| Imagens | Cloudinary → Media Library |
| Emails | Brevo → Transactional → Logs; tabela `Email` (estado/erro) |
| Tarefas | cron-job.org → histórico de execuções |
| Web Vitals | `POST /api/metricas` (registos nos logs) |

## Tarefa agendada `/api/internos/manutencao`

Corre a cada minuto: expira reservas/pedidos vencidos (liberta lugares) e envia a fila de emails (com novas tentativas). Se parar: reservas ficam presas até alguém consultar o pedido, e **emails (verificação, ingressos) deixam de sair**. Active alertas no cron-job.org.

## Rotinas

| Frequência | Acção |
|---|---|
| Diária | Ver erros 500 nos Logs; ver emails `FALHADO` (painel `/administracao`) e reenviar |
| Diária | Rever eventos `PENDENTE` e pedidos `REEMBOLSAR` no painel de administração |
| Semanal | Estado do cron-job.org; uso do plano gratuito (Neon, Cloudinary, Brevo ≈ 300 emails/dia) |
| Mensal | `npm audit`, actualizar dependências por PR, rodar segredos se houve saída de pessoas |

## Backups

- **Neon** (plano gratuito): janela curta de restauro a um ponto no tempo (*Restore*) e **branches**: crie um branch antes de migrações destrutivas. Confirme a janela actual no painel do Neon.
- **Export lógico** (recomendado semanal e antes de grandes migrações), a partir do seu computador com `pg_dump` e a URL **directa**:
  ```bash
  pg_dump "<DIRECT_URL>" -Fc -f billet_$(date +%F).dump
  ```
  Guarde fora do repositório. Restauro: `pg_restore -d "<nova BD>" --clean billet_AAAA-MM-DD.dump`.
- Imagens: o Cloudinary é a fonte; faça export periódico se forem críticas.

## Reembolsos

1. O pagamento chegou depois de a reserva expirar e sem lugares → pedido `REEMBOLSAR`.
2. Administração devolve o dinheiro **fora da plataforma** (banco/EMIS).
3. Marcar em `/administracao` → `REEMBOLSADO`.

## Segurança

- Segredos só no Vercel/gestor de segredos; rodar após suspeita de fuga (mudar `SESSAO_SEGREDO` termina todas as sessões).
- Contas demo da semente: **mude/apague** as palavras-passe antes de dados reais.
- Promover ADMIN apenas pelo painel e a pessoas necessárias.
- Dependências: `npm audit`; Dependabot recomendado.
- Webhook só aceita assinatura HMAC válida.
- Cabeçalho `Origin` verificado nas mutações; cookies `httpOnly/SameSite=Lax/Secure`.
- Dados pessoais (nome, email, contacto, IBAN do organizador): não registar em logs; responder a pedidos de eliminação conforme a lei de protecção de dados aplicável.

## Perguntas frequentes

**O site demora ~1 s no primeiro acesso depois de parado.** Cold start do Neon/Vercel. Normal no plano gratuito.

**Utilizador diz que não recebeu o email.** Ver tabela `Email` (estado/erro) e Brevo Logs; reenviar pelo painel; verificar spam e remetente verificado.

**Ingresso já usado?** `usadoEm` preenchido em `Ingresso`; a validação é de uso único.

**Posso mudar o URL do site?** Sim: altere `APP_URL`, redeploy, e o URL do cron e do webhook do fornecedor.

**Como apago um evento?** Arquive-o (`ARQUIVADO`) no painel; evita perder histórico de vendas.
