# 16 · Segurança e correcções (Fases 0 e 1): como publicar

## Antes de publicar

1. **Palavra-passe do Neon:** se ainda não a mudou, faça-o (Neon → Roles → Reset password) e actualize `DATABASE_URL` e `DIRECT_URL` na Vercel.
2. **Repositório privado** no GitHub.
3. Cópia de segurança: criar uma branch no Neon.

## Publicar

```bash
# retirar os segredos do Git (os ficheiros continuam no seu computador)
git rm -r --cached --ignore-unmatch .env.neon CORRER_MIGRACOES_NEON.txt

# depois de aplicar as alterações
npm ci
npm run tipos
npm run bd:implantar            # com o .env a apontar para a base LOCAL
```

Migrar o Neon **antes** de enviar para a `main`:

```bash
read -rsp "Ligação pooled: " DATABASE_URL; echo
read -rsp "Ligação directa: " DIRECT_URL; echo
export DATABASE_URL DIRECT_URL
npx prisma migrate status       # deve faltar 20261224120000_seguranca
npx prisma migrate deploy
```

Na mesma janela, tratar das contas online (mostra a base de dados em que está a mexer):

```bash
npm run conta -- admins                              # há algum que não reconhece?
npm run conta -- palavra-passe admin@billetangola.ao
npm run conta -- desactivar-demo                     # arquiva os dados de demonstração
unset DATABASE_URL DIRECT_URL
```

`desactivar-demo` retira do site os eventos, espaços e influenciadores de demonstração. Se ainda precisa deles para mostrar o site, deixe para o lançamento.

## Variáveis na Vercel

| Variável | O que fazer |
|---|---|
| `PERMITIR_PAGAMENTOS_SIMULADOS` | Enquanto for `true`, o site mostra o aviso de demonstração. Retire-a para desactivar as compras |
| `ADMIN_DOIS_FACTORES` | `true` **só depois** de confirmar que os emails chegam. Se ficar sem acesso, volte a `false` e faça Redeploy |
| `SESSAO_SEGREDO`, `CRON_SEGREDO`, `PAGAMENTOS_SEGREDO_WEBHOOK` | Gerar valores novos (`openssl rand -hex 32`) e actualizar o `CRON_SEGREDO` também no cron-job.org |

## Verificar online

- [ ] Ler um QR à entrada com um telemóvel.
- [ ] Criar um evento com fotos e um vídeo de mais de 5 MB (envio directo para o Cloudinary).
- [ ] Iniciar sessão como administrador.
- [ ] Vercel → Logs: procurar `"tipo":"csp"`. Sem avisos durante uns dias, a política pode passar a ser imposta.
- [ ] GitHub: activar *Secret scanning* e *Dependabot alerts*.

## O que mudou no comportamento

- Um novo pedido substitui a reserva pendente anterior da mesma conta para o mesmo evento.
- As listas públicas mostram só eventos por terminar.
- Ofertas: máximo de 200 ingressos em 24 horas por organizador.

## Por resolver

- `npm audit` mantém alertas apenas nas ferramentas de teste (`vitest` e dependências); não vão para o site.
- `esquemas.test.ts` espera um máximo de 10 ingressos e o código permite 50: falta decidir a regra.
