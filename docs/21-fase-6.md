# Fase 6 — passagem a produção

O código desta fase está feito. Os pontos com ☐ só podem ser feitos por quem tem acesso às contas.

## 1. Planos (F6.1)

Valores verificados em Dezembro de 2026; confirme nas páginas antes de decidir.

| Serviço | Plano gratuito | Para vender ingressos |
|---|---|---|
| Vercel Hobby | só uso pessoal ou não comercial; 100 GB de tráfego | **obrigatório passar a Pro** (20 USD por mês por programador) |
| Neon Free | 1 GB por projecto, 100 horas de computação por mês, histórico de 6 horas | passar a um plano pago assim que houver vendas |
| Brevo Free | 300 emails por dia (os restantes ficam em espera) | um evento com mais de 300 compras num dia exige plano pago |
| Cloudinary Free | 25 créditos por mês (1 crédito = 1 GB ou 1000 transformações) | suficiente no início; vigiar o consumo |

- ☐ Passar o Vercel a Pro.
- ☐ Decidir Neon e Brevo conforme o número de vendas esperado.

## 2. Domínio e emails (F6.2)

1. ☐ Vercel → projecto → **Domains** → adicionar o domínio e criar no registador os registos indicados.
2. ☐ Mudar `APP_URL` para `https://o-seu-dominio` (Production) e voltar a implantar.
3. ☐ Brevo → **Senders, domains & dedicated IPs** → autenticar o domínio. Copie os registos DKIM e o código Brevo.
4. ☐ SPF: um único registo `TXT` na raiz (siga o valor indicado pelo fornecedor).
5. ☐ DMARC: `TXT` em `_dmarc` — comece com `v=DMARC1; p=none; rua=mailto:dmarc@o-seu-dominio` e passe a `p=quarantine` quando os relatórios estiverem limpos.
6. ☐ `EMAIL_REMETENTE` com um endereço desse domínio.
7. Verificar: `npm run dns -- o-seu-dominio`
8. Testar: `npm run email:teste -- conta@gmail.com` e depois `-- conta@outlook.com en`. No `.env` ponha temporariamente o SMTP de produção.
   - ☐ Chegam à caixa de entrada (não ao spam).
   - ☐ O código QR aparece e é lido pelo leitor de entradas.
   - ☐ Lêem-se bem no telemóvel.

## 3. Tarefas agendadas e vigilância (F6.3 e F6.4)

- ☐ cron-job.org: confirmar que `/api/internos/manutencao` corre **a cada minuto** com resposta 200 (ver doc 06) e activar a notificação por email em caso de falha.
- ☐ Monitor de disponibilidade (por exemplo UptimeRobot): vigiar `https://o-seu-dominio/api/saude`.
  - `200` — site, base de dados e tarefas em ordem.
  - `503` — base de dados inacessível, ou as tarefas não correm há mais de 15 minutos.
- ☐ Vercel → variável `ALERTAS_EMAIL` com o endereço da equipa. Cada erro novo do servidor envia um email (máximo um por hora por erro e dez por dia; emails, telefones e IBAN são ocultados). Se a base de dados estiver em baixo o alerta não sai: é o monitor que avisa.

## 4. Cópias de segurança (F6.4)

O ficheiro `.github/workflows/copia.yml` faz todos os dias uma cópia cifrada, repõe-na numa base vazia para provar que funciona e guarda-a 30 dias.

1. ☐ GitHub → Settings → Secrets and variables → Actions:
   - `COPIA_URL`: ligação **directa** do Neon (sem `-pooler`).
   - `COPIA_SEGREDO`: frase longa e aleatória. **Guarde-a também fora do GitHub**: sem ela a cópia não se abre.
2. ☐ Actions → «Cópia da base de dados» → **Run workflow**, e confirmar que termina a verde.

Sem os segredos, o trabalho termina com um aviso e **não há cópia**. O repositório deve ser privado; se for público, os artefactos podem ser descarregados por outras pessoas (daí a cifra). Em repositórios públicos o GitHub desliga tarefas agendadas após 60 dias sem actividade.

Repor (numa base **vazia**, por exemplo um ramo novo do Neon):

```bash
REPOR_URL="postgresql://…" COPIA_SEGREDO="…" scripts/repor.sh billet.dump.gpg
```

As imagens (Cloudinary) não fazem parte desta cópia.

## 5. Preview separado (F6.4)

- ☐ Neon → **Branches** → criar o ramo `preview`.
- ☐ Vercel → Environment Variables: `DATABASE_URL` e `DIRECT_URL` do ramo `preview` apenas no ambiente **Preview** (as de produção só em **Production**).
- ☐ Não usar em Preview o SMTP nem as chaves de pagamento de produção.

## 6. Testes e proteger o `main` (F6.5)

O CI corre tipos, lint, testes e, num segundo trabalho, aplica as migrações numa base vazia, compila e faz o percurso completo no navegador (criar evento → aprovar → pagar → validar entrada).

- ☐ GitHub → Settings → Rules → **New branch ruleset** para `main`: exigir pull request e os estados `verificar` e `ponta-a-ponta`. Em repositórios privados no plano gratuito do GitHub estas regras podem não ser aplicadas.

Para correr o percurso no seu computador (usa a base local e cria contas `@e2e.teste`):

```bash
npx playwright install chromium   # só a primeira vez
npm run build && npm run test:e2e
```

A regra dos ingressos por compra é: até 50 no pedido, limitado pelo máximo definido em cada tipo (10 por omissão). O teste antigo, que esperava 10, foi actualizado.

## 7. Teste de carga (F6.5)

```bash
npm run build && PERMITIR_PAGAMENTOS_SIMULADOS=true npm start
npm run carga -- 500 100        # noutro terminal
```

Resultados no ambiente de ensaio (2 processadores, PostgreSQL local):

| Compradores / lugares | Aceites | Esgotado | Erros | Mediana | p95 |
|---|---|---|---|---|---|
| 200 / 50 | 50 | 150 | 0 | 2,1 s | 2,4 s |
| 500 / 100 | 100 | 400 | 0 | 3,7 s | 4,5 s |

Não houve vendas acima da lotação. Os tempos **não** representam a produção (Vercel e Neon têm outros limites, como o número de ligações à base de dados); o script recusa servidores que não sejam locais.

## Antes de abrir ao público

- ☐ Pagamentos reais: o fornecedor actual é o **simulado**. Sem um fornecedor real não se pode vender (ver `17-fase-2.md`).
- ☐ Páginas legais revistas por um jurista.
- ☐ Repositório privado, palavra-passe do Neon mudada e `.env.neon` fora do Git.
