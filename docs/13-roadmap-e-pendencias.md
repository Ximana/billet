# 13 — Roadmap e pendências

## Pendente para produção "a sério"

| # | Item | Notas |
|---|---|---|
| 1 | **Pagamentos reais** | Doc 12. Hoje só simulado. |
| 2 | **Limitador distribuído** | `src/servidor/limitador.ts` é em memória, por instância (aproximado em serverless). Migrar para Redis/Upstash (plano gratuito existe). |
| 3 | **Cache entre instâncias** | `unstable_cache`/ISR são por instância; invalidar com `revalidateTag` só chega à instância que recebeu a mutação. Aceitável com tráfego baixo; rever com escala. |
| 4 | **Upload e limite de 4,5 MB** | Funções do Vercel limitam o corpo a 4,5 MB. Para ficheiros maiores, upload directo ao Cloudinary com assinatura. |
| 5 | **Auditoria de administração** | Registar quem fez o quê (decisões, papéis, reembolsos). |
| 6 | **Testes E2E e de carga** | Playwright para os fluxos críticos (compra, criar evento). |
| 7 | **Reembolso automático** | Depende do fornecedor. |
| 8 | **Monitorização** | Alertas de erros (Sentry/Vercel) e uptime. |
| 9 | **Domínio próprio e email com SPF/DKIM** | Melhora a entrega de emails. |
| 10 | **Conformidade** | Termos, privacidade, eliminação de dados. |

## Limites conhecidos dos planos gratuitos

- **Vercel Hobby:** cron só diário (por isso usamos cron-job.org); uso comercial não permitido pelos termos — para exploração comercial migre para Pro.
- **Neon free:** suspende após inactividade (cold start); armazenamento e horas de computação limitados.
- **Brevo free:** ~300 emails/dia.
- **Cloudinary free:** créditos mensais de armazenamento/transformações.
- Confirme sempre os limites actuais nos sites dos fornecedores.

## Ideias futuras

Pesquisa com facetas (data/preço), transferência de ingressos, lista de espera, QR offline para controlo de acessos, app de validação, multi-idioma, painel de métricas do organizador, cupões.

## Como propor mudanças

Abrir *issue* descrevendo problema e proposta; se mexer na arquitectura, escrever uma nota de decisão curta e juntá-la ao doc 02 (tabela "Decisões").

## Ideias ligadas a sessões e ingressos (próxima iteração)

- **Ingressos por sessão** («passe do dia 1», «passe completo»): hoje o organizador resolve criando tipos com nomes como «Dia 1 — Normal».
- **Mapa de lugares / lugares numerados** (bancada, camarote com numeração).
- Relatório com **vendas por dia** e por sessão, e relatório para a administração (todos os eventos).
- Fonte Poppins nos PDF (hoje usa Helvetica, tipo de letra padrão do PDF).
