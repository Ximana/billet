/**
 * Mostra os últimos emails que o site quis enviar, com as ligações. Útil em local, sem servidor de email.
 *   npm run emails            (os 5 últimos)
 *   npm run emails -- 20
 */
import { PrismaClient } from '@prisma/client';

const url = process.env.DATABASE_URL;
if (!url || !['localhost', '127.0.0.1'].includes(new URL(url).hostname)) {
  console.error('Recusado: os emails têm ligações privadas, só se mostram de uma base de dados local.');
  process.exit(1);
}
const bd = new PrismaClient();

async function principal() {
  const lista = await bd.email.findMany({ orderBy: { criadoEm: 'desc' }, take: Number(process.argv[2]) || 5 });
  if (!lista.length) console.log('Ainda não há emails.');
  for (const e of lista.reverse()) {
    console.log(`\n${e.criadoEm.toLocaleString('pt-AO', { timeZone: 'Africa/Luanda' })}  [${e.estado}]\nPara: ${e.para}\nAssunto: ${e.assunto}`);
    for (const ligacao of new Set(e.texto.match(/https?:\/\/[^\s<>"]+/g))) console.log(`  ${ligacao}`);
  }
}

principal().finally(() => bd.$disconnect());
