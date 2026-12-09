# 04 — API

Rotas em `src/app/api/**/route.ts`. Resposta de erro uniforme:

```json
{ "erro": "mensagem", "campos": { "email": "Email inválido" } }
```

`campos` só aparece em erros de validação. Códigos usados: 400 validação, 401 sem sessão, 403 sem permissão/Origin inválido, 404 não encontrado (também para recursos de terceiros), 409 conflito, 429 limite excedido.

## Segurança comum

- Mutações (`POST/PATCH/DELETE`) exigem cabeçalho `Origin` igual ao do site.
- Sessão por cookie `billet_sessao` (httpOnly).
- Guardas: `exigirUtilizador`, `exigirUtilizadorVerificado` (email confirmado), `exigirAdmin`.

## Rotas

### Autenticação
| Rota | Acesso | Notas |
|---|---|---|
| `POST /api/auth/registar` | público | 10 / 15 min por IP |
| `POST /api/auth/entrar` | público | 30 / 15 min por IP e 8 / 15 min por IP+email |
| `POST /api/auth/sair` | sessão | apaga cookies |
| `GET /api/auth/eu` | sessão | utilizador actual |
| `POST /api/auth/verificar-email` | público | token; 20 / 15 min |
| `POST /api/auth/reenviar-verificacao` | sessão | 3 / 15 min |
| `POST /api/auth/esqueci-palavra-passe` | público | 10 / 15 min IP; 3 / 15 min email; resposta neutra |
| `POST /api/auth/redefinir-palavra-passe` | público | 10 / 15 min; invalida sessões antigas |

### Catálogo
| Rota | Acesso | Notas |
|---|---|---|
| `GET /api/categorias` | público | |
| `GET /api/eventos?q=&categoria=&pagina=` | público | só `PUBLICADO`; paginado; `Cache-Control` público |
| `GET /api/eventos/:id` | público | |
| `POST /api/eventos` | verificado | multipart: `dados` (JSON), `principal`, `galeria`; cria `PENDENTE`. `dados.sessoes`: 1–30 × `{ data, horaInicio, horaFim, local }`; `dados.ingressos`: 1–20 × `{ nome, descricao?, lugares, preco, limiteCompra? (1–50, por omissão 10) }` |

### Compra
| Rota | Acesso | Notas |
|---|---|---|
| `POST /api/pedidos` | verificado | reserva 10 min |
| `POST /api/pagamentos` | sessão | `{ pedidoId, metodo, telemovel? }` |
| `GET /api/pagamentos/:id` | sessão | consulta e aplica estado |
| `POST /api/pagamentos/webhook` | HMAC | corpo JSON `{ referenciaExterna, estado: PENDENTE\|CONFIRMADO\|FALHADO }`; `x-assinatura` = HMAC-SHA256 em hex do corpo bruto com `PAGAMENTOS_SEGREDO_WEBHOOK`; 401 se inválida |
| `GET /api/ingressos` | sessão | meus ingressos |
| `GET /api/ingressos/:codigo/qr` | sessão | SVG, cache imutável |
| `POST /api/ingressos/validar` | organizador/admin | `{ "codigo": "BLT-…" }`, uso único |

### Gestão (dono do evento)
| Rota | Notas |
|---|---|
| `GET /api/gestao/eventos` | eventos do utilizador |
| `PATCH /api/gestao/eventos/:id/vendas` | encerrar/reabrir vendas |
| `POST /api/gestao/eventos/:id/ofertas` | cortesias (por email) |
| `GET /api/gestao/eventos/:id/relatorio?formato=pdf\|xlsx\|csv` | Relatório de vendas (PDF por omissão; PDF e Excel com logótipo e receita por método de pagamento; ver `src/servidor/relatorios/`) |

### Administração (`ADMIN`)
| Rota | Notas |
|---|---|
| `POST /api/admin/eventos/:id/decisao` | `{ decisao: PUBLICADO \| RECUSADO \| ARQUIVADO, motivo? }` |
| `POST /api/admin/pedidos/:id/reembolsar` | marca `REEMBOLSADO` (o reembolso financeiro é manual) |
| `PATCH /api/admin/utilizadores/:id/papel` | promover/despromover |
| `POST /api/admin/emails/:id/reenviar` | recoloca na fila |

### Interno e outros
| Rota | Acesso | Notas |
|---|---|---|
| `GET/POST /api/internos/manutencao` | `Authorization: Bearer $CRON_SEGREDO` | expira reservas, envia fila de emails |
| `POST /api/metricas` | público | Web Vitals; 60 / min por IP |
| `GET /api/ficheiros/:nome` | público | só ficheiros antigos em disco |

## Como adicionar uma rota

1. Esquema zod em `src/servidor/validacao/`.
2. Regra de negócio em `src/servidor/servicos/`.
3. `route.ts` fino: `limitar(...)` se for pública → guarda de sessão → validar → serviço → resposta via `http.ts`.
4. Teste de integração em `testes/integracao/`.
5. Actualizar este documento.
