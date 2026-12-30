import { execSync } from 'node:child_process';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { CONTAS, PALAVRA_PASSE } from './dados';

/** Cria as contas do ensaio e as categorias. Recusa qualquer base de dados que não seja local. */
export default async function preparar() {
  const url = process.env.DATABASE_URL;
  if (!url || !['localhost', '127.0.0.1'].includes(new URL(url).hostname)) {
    throw new Error('Os testes de ponta a ponta escrevem na base de dados: DATABASE_URL tem de ser local.');
  }
  execSync('npm run bd:categorias', { stdio: 'inherit' });
  const bd = new PrismaClient();
  try {
    const palavraPasseHash = await bcrypt.hash(PALAVRA_PASSE, 10);
    for (const c of Object.values(CONTAS)) {
      const dados = { ...c, contacto: '923000000', palavraPasseHash, emailVerificadoEm: new Date() };
      await bd.utilizador.upsert({ where: { email: c.email }, create: dados, update: dados });
    }
    await bd.limite.deleteMany();
  } finally {
    await bd.$disconnect();
  }
}
