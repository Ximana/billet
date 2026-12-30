# 17 — Fase 2: pagamentos e dinheiro

## Feito

- Pagamentos tardios, substituídos ou duplicados terminam em ingressos ou reembolso.
- O fornecedor é consultado antes de expirar e na reconciliação (quando o fornecedor o permite).
- Referência válida 60 minutos; Express 10 minutos.
- Ingressos de 0 Kz emitidos sem pagamento, com o limite por compra aplicado por conta.
- Campanha recusada: pacote e cachês ficam a reembolsar; o cachê só se repassa com a campanha aprovada.
- Repasses aos organizadores (administração → Repasses), com comissão, comprovativo e confirmação de identidade.

## Por decidir (valores assumidos)

| Decisão | Assumido | Como mudar |
|---|---|---|
| Comissão sobre ingressos | 10 % | `COMISSAO_INGRESSOS_PERCENTAGEM` |
| Quando se paga o organizador | depois de o evento terminar | código (`repasses.ts`) |
| Validade da referência | 60 min | `PAGAMENTOS_PRAZO_REFERENCIA_MIN` |
| Cachê pago antes de a campanha ser aprovada | permitido (reembolsado se recusada) | código |

A comissão fica gravada em cada venda: mudar o valor só afecta vendas novas. As vendas anteriores a esta versão ficam com 0 %.

## Não feito (depende de terceiros)

- **Fornecedor real** (F2.1): falta contrato, credenciais de teste e documentação. Ver `12-pagamentos-reais.md`.
- **Facturação e impostos** (F2.6): confirmar com um contabilista (AGT, IVA, software certificado).

## Publicar

Há uma migração (`20261225120000_pagamentos`). Aplicar **primeiro** na base de produção (`npm run bd:implantar` com as ligações do Neon) e só depois enviar para a `main`. As fases 0 e 1 (`16-fases-0-e-1.md`) têm de estar aplicadas antes.
