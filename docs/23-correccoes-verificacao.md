# Correcções da verificação (Janeiro de 2027)

## O que mudou

**Ingressos e eventos**
- Depois de transferir um ingresso, só o novo dono o vê. Transferir não dá direito a pedir mais ingressos gratuitos.
- Num evento publicado, o título, a descrição, o nome do organizador, as imagens, os vídeos, as sessões, os preços e o link online só mudam depois de aprovados. Contactos e IBAN entram logo (um IBAN novo volta a exigir verificação).
- O IBAN pode ser corrigido mesmo depois de o evento terminar («Corrigir IBAN») e passa a ter os dígitos de controlo validados.
- Eventos online: campo para o link de acesso, visível só a quem tem ingresso.
- Não se arquivam eventos com ingressos válidos nem se oferecem ingressos de eventos terminados.

**Dinheiro**
- Os relatórios contam o preço pago, sem convites e sem reembolsos.
- Um reembolso de um ingresso já repassado é descontado no repasse seguinte que o cubra.
- Os dados da referência seguem por email e aparecem em «A minha conta».

**Publicidade e administração**
- O influenciador indica o link da publicação antes do repasse. A administração pode cancelar e reembolsar um cachê pago e retirar um anúncio activo.
- A administração pode suspender e reactivar contas e retirar a verificação de identidade.
- Quem tem cachês por receber não pode eliminar a conta.

**Robustez**
- Palavras-passe fáceis são recusadas; limites na criação de conteúdos; CSV protegido contra fórmulas; páginas da administração ajustadas ao telemóvel.

## Publicar (pela ordem)

Correr na pasta do projecto.

```bash
# 1. Apagar dois ficheiros antigos (copiar o .zip por cima não apaga ficheiros)
rm -f "src/app/[idioma]/loading.tsx" "src/app/[idioma]/evento/[id]/loading.tsx"

# 2. Na sua máquina
npm ci
npm run bd:implantar
npm run dev          # experimentar e depois Ctrl+C

# 3. Base de dados online (ANTES do git push). Só acrescenta; não apaga dados.
npx --yes dotenv-cli -e .env.neon -- npx prisma migrate deploy

# 4. Enviar (a Vercel publica sozinha)
git add -A
git commit -m "Correcções da verificação"
git push
```

Se o passo 3 falhar, **não faça o passo 4**: o código novo precisa das colunas novas.

## Por fazer
Pagamentos reais, facturação, lista de participantes, lembretes por email, filtros por data e cidade, paginação dos catálogos, textos legais revistos e dados da empresa.
