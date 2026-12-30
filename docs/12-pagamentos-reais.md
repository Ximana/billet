# 12 — Pagamentos reais (EMIS / Multicaixa)

Hoje só existe o fornecedor **simulado** (`src/servidor/pagamentos/simulado.ts`). A integração real é pequena porque o fluxo depende apenas de uma interface.

## Contrato (`src/servidor/pagamentos/fornecedor.ts`)

```ts
interface FornecedorPagamento {
  reconciliavel: boolean; // true: `consultar` diz o que foi pago de facto, mesmo após cancelar/expirar
  iniciarExpress(dados: { pagamentoId; montante; descricao }, telemovel: string): Promise<{ referenciaExterna: string }>;
  gerarReferencia(dados): Promise<{ referenciaExterna: string; entidade: string; referencia: string }>;
  consultar(referenciaExterna: string, criadoEm: Date): Promise<'PENDENTE' | 'CONFIRMADO' | 'FALHADO'>;
}
```

- `referenciaExterna` é o identificador do pagamento **no fornecedor**; fica gravado em `Pagamento.referenciaExterna` (único) e é a chave do webhook.
- `montante` é inteiro em kwanzas.

## Passos

1. Obter contrato/credenciais sandbox do agregador (EMIS ou equivalente) e a documentação da API.
2. Criar `src/servidor/pagamentos/emis.ts` a implementar `FornecedorPagamento` (chamadas HTTP com `fetch`; tempo limite e tratamento de erros → `ErroAplicacao`).
3. Registar em `obterFornecedor()` (`if (nome === 'emis') return fornecedorEmis;`).
4. Novas variáveis (ex.: `EMIS_URL_BASE`, `EMIS_CHAVE`, `EMIS_SEGREDO`): `.env.example`, doc 08 e Vercel.
5. Webhook: configurar no painel do fornecedor o URL `https://<dominio>/api/pagamentos/webhook`. O corpo tem de seguir `{ referenciaExterna, estado }` (ver `esquemaWebhook`); se o fornecedor usar outro formato/assinatura, **adapte a rota** (mantendo verificação de assinatura com comparação de tempo constante e o corpo bruto).
6. Testes: unitários do fornecedor com `fetch` simulado + os de integração existentes (`pagamentos.test.ts`, `webhook.test.ts`).
7. Produção: `PAGAMENTOS_FORNECEDOR=emis` e **remover** `PERMITIR_PAGAMENTOS_SIMULADOS`.
8. Homologação: percorrer em sandbox → sucesso, recusa, expirado, pago tarde (`REEMBOLSAR`), webhook repetido (idempotência).

## Garantias que o fluxo já dá (não quebrar)

- **Idempotência:** `aplicarEstadoExterno` só transita `PENDENTE → …` uma vez (`updateMany` condicional); webhooks repetidos são seguros.
- **Nenhum pagamento se perde:** uma confirmação é aceite mesmo em pagamentos cancelados, expirados ou recusados. Termina em ingressos ou num registo de reembolso (administração → Reembolsos).
- **Pagamento em duplicado:** o pedido é pago uma vez; os restantes ficam a reembolsar.
- **Reconciliação:** a tarefa de manutenção consulta os pagamentos por confirmar dos últimos 7 dias (só se `reconciliavel`). No fornecedor real tem de ser `true`.
- **Prazos:** `PAGAMENTOS_PRAZO_EXPRESS_MIN` e `PAGAMENTOS_PRAZO_REFERENCIA_MIN`. Gerar a referência no fornecedor com a mesma validade.
- Confirmar sempre pelo servidor (webhook/consulta); **nunca** confiar no cliente.

## Reembolsos

A plataforma só **regista** o reembolso (`REEMBOLSADO`). Automatizar exigirá um método `reembolsar` na interface e na API do fornecedor.

## Conformidade

Nunca guardar dados de cartão. Guardar apenas referências e estado. Confirmar requisitos legais/fiscais (facturação, protecção de dados) com o fornecedor e jurista.
