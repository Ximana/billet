/**
 * Manutenção de contas, a correr no seu computador com as ligações da base de dados no ambiente.
 *   npm run conta -- admins
 *   npm run conta -- criar-admin voce@exemplo.com
 *   npm run conta -- palavra-passe admin@billetangola.ao
 *   npm run conta -- desactivar-demo
 */
import { randomBytes } from 'node:crypto';
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { eventosDemo } from '../prisma/dados-demo';

const bd = new PrismaClient();
const CONTAS_DEMO = ['paulo@billetangola.ao', 'ana.star@billetangola.ao', 'kiala.tv@billetangola.ao', 'lu.sabores@billetangola.ao'];

/** Pergunta sem mostrar o que é escrito. */
function perguntarEmSegredo(pergunta: string): Promise<string> {
  process.stdout.write(pergunta);
  const mudo = new Writable({ write: (_c, _e, feito) => feito() });
  const rl = createInterface({ input: process.stdin, output: mudo, terminal: true });
  return new Promise((r) => rl.question('', (resposta) => { rl.close(); process.stdout.write('\n'); r(resposta); }));
}

async function pedirPalavraPasse(): Promise<string> {
  const nova = await perguntarEmSegredo('Palavra-passe (mínimo 12 caracteres): ');
  if (nova.length < 12 || nova.length > 72) throw new Error('A palavra-passe tem de ter entre 12 e 72 caracteres.');
  if (nova !== (await perguntarEmSegredo('Repita a palavra-passe: '))) throw new Error('As palavras-passe não coincidem.');
  return nova;
}

async function mudarPalavraPasse(email: string, nova: string) {
  const r = await bd.utilizador.updateMany({
    where: { email: email.toLowerCase() }, data: { palavraPasseHash: await bcrypt.hash(nova, 12), sessoesDesde: new Date() },
  });
  return r.count;
}

async function principal() {
  const [comando, argumento] = process.argv.slice(2);
  console.log(`Base de dados: ${new URL(process.env.DATABASE_URL ?? 'postgresql://desconhecida').hostname}`);

  if (comando === 'admins') {
    const lista = await bd.utilizador.findMany({ where: { papel: 'ADMIN' }, select: { email: true, criadoEm: true }, orderBy: { criadoEm: 'asc' } });
    lista.forEach((u) => console.log(`${u.email}  (criado em ${u.criadoEm.toISOString().slice(0, 10)})`));
  } else if (comando === 'criar-admin' && argumento) {
    const email = argumento.trim().toLowerCase();
    if (!email.includes('@')) throw new Error('Indique um email válido.');
    if (await bd.utilizador.findUnique({ where: { email } })) throw new Error('Já existe uma conta com esse email.');
    const palavraPasse = await pedirPalavraPasse();
    await bd.utilizador.create({ data: { email, nome: 'Administrador', papel: 'ADMIN', palavraPasseHash: await bcrypt.hash(palavraPasse, 12), emailVerificadoEm: new Date() } });
    console.log('Administrador criado.');
  } else if (comando === 'palavra-passe' && argumento) {
    const nova = await pedirPalavraPasse();
    if (!(await mudarPalavraPasse(argumento, nova))) throw new Error('Não existe nenhuma conta com esse email.');
    console.log('Palavra-passe alterada. As sessões abertas dessa conta foram terminadas.');
  } else if (comando === 'desactivar-demo') {
    let contas = 0;
    for (const email of CONTAS_DEMO) contas += await mudarPalavraPasse(email, randomBytes(32).toString('base64url'));
    const eventos = await bd.evento.updateMany({ where: { slug: { in: eventosDemo.map((e) => e.id) } }, data: { estado: 'ARQUIVADO', destaque: false } });
    const espacos = await bd.espaco.updateMany({ where: { id: { startsWith: 'demo-' } }, data: { estado: 'ARQUIVADO' } });
    const influenciadores = await bd.influenciador.updateMany({ where: { utilizador: { email: { in: CONTAS_DEMO } } }, data: { estado: 'SUSPENSO' } });
    const campanhas = await bd.campanha.updateMany({ where: { dono: { email: { in: CONTAS_DEMO } }, estado: 'ACTIVA' }, data: { activaAte: new Date() } });
    console.log(`Desactivados: ${contas} contas, ${eventos.count} eventos, ${espacos.count} espaços, ${influenciadores.count} influenciadores, ${campanhas.count} campanhas.`);
    console.log('A conta de administrador não foi alterada: use «palavra-passe admin@billetangola.ao».');
  } else {
    console.log('Comandos: admins | criar-admin <email> | palavra-passe <email> | desactivar-demo');
    process.exitCode = 1;
  }
}

principal()
  .catch((e) => { console.error(e instanceof Error ? e.message : e); process.exitCode = 1; })
  .finally(() => bd.$disconnect());
