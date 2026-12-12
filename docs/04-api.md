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
| `POST /api/eventos` | verificado | multipart: `dados` (JSON), `principal`, `galeria`; cria `PENDENTE`. `dados.sessoes`: 1–30 × `{ data, horaInicio, horaFim, local, categoria (slug), formato (Presencial\|Online\|Híbrido) }` — categoria e formato são **por sessão** (já não existem no nível do evento); `dados.ingressos`: 1–20 × `{ nome, descricao?, lugares, preco, limiteCompra? (1–50, por omissão 10) }` |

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
| `GET /api/gestao/eventos/:id/relatorio?formato=pdf\|xlsx\|csv` | Relatório de vendas (PDF por omissão; PDF e Excel com receita por método de pagamento; ver `src/servidor/relatorios/`) |

### Entrada, porta e bilhetes
| Rota | Acesso | Notas |
|---|---|---|
| `POST /api/ingressos/validar` | dono do evento / admin | `{ codigo, eventoId? }`; marca o ingresso como usado (409 se já usado, 403 se for de outro evento) |
| `GET /api/gestao/eventos/:id/entrada` | dono / admin | `{ total, entraram, porTipo }` |
| `POST /api/gestao/eventos/:id/porta` | dono / admin | `{ tipoId, quantidade, email?, contacto? }`: cria o pedido de uma venda à porta; o pagamento segue por `/api/pagamentos` |
| `GET/POST /api/gestao/eventos/:id/porta/:pedidoId` | dono / admin | GET: estado e ingressos; POST `{ accao: 'ENTRAR' }`: entrada imediata |
| `GET /api/pedidos/:id/ingressos` | titular | códigos para enviar por WhatsApp |
| Página `/bilhete/:codigo` | público | mostra o QR a quem tem a ligação |

### Lugares para evento
| Rota | Acesso | Notas |
|---|---|---|
| `POST /api/espacos` | utilizador verificado | multipart `dados` + `imagens` (1 a 8); fica `PENDENTE` |
| `POST/PATCH /api/espacos/:id` | dono | POST edita (`imagensManter` = fotos a manter); PATCH `{ accao: ARQUIVAR \| REACTIVAR }` |
| `POST /api/espacos/:id/contacto` | utilizador verificado | `{ data?, pessoas?, mensagem }`; envia email ao proprietário (5 / hora) |
| `POST /api/admin/espacos/:id/decisao` | `ADMIN` | `{ decisao: PUBLICADO \| RECUSADO, motivo? }` |

### Publicitar
| Rota | Acesso | Notas |
|---|---|---|
| `GET /api/influenciadores` | público | influenciadores aprovados |
| `GET/POST /api/influenciadores/eu` | utilizador verificado | meu perfil; POST multipart `dados` + `foto`; fica em análise |
| `GET /api/influenciadores/eu/propostas` | influenciador | propostas recebidas (só de campanhas já pagas) |
| `GET/POST /api/publicidade/campanhas` | utilizador verificado | minhas campanhas; POST multipart `dados` + `imagem` |
| `POST /api/publicidade/campanhas/:id/propostas` | dono | `{ influenciadores: [{ id, cache? }] }` |
| `POST /api/publicidade/propostas/:id` | as duas partes | `{ accao: ACEITAR \| RECUSAR \| CANCELAR \| CONTRAPROPOR{valor} \| MENSAGEM{texto} }`; negociação por turnos |
| `POST /api/publicidade/pagamentos` | dono | `{ alvo: CAMPANHA \| PROPOSTA, id, metodo, telemovel? }`; `GET /api/publicidade/pagamentos/:id` consulta |

### Administração (`ADMIN`)
| Rota | Notas |
|---|---|
| `POST /api/admin/eventos/:id/decisao` | `{ decisao: PUBLICADO \| RECUSADO \| ARQUIVADO, motivo? }` |
| `POST /api/admin/campanhas/:id/decisao` | `{ decisao: ACTIVA \| RECUSADA, motivo? }` |
| `POST /api/admin/campanhas/:id/redes` | regista uma publicação nas redes (até ao limite do pacote) |
| `POST /api/admin/influenciadores/:id/decisao` | `{ decisao: APROVADO \| RECUSADO \| SUSPENSO, motivo? }` |
| `POST /api/admin/propostas/:id/repasse` | marca o cachê como repassado ao influenciador |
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
