import { execSync } from 'node:child_process';
import { loadEnv } from 'vite';

/** Recria o esquema na base de dados de testes antes dos testes de integração. */
export default function preparar() {
  if (process.argv.join(' ').includes('unitarios')) return; // os unitários não usam base de dados
  const url = loadEnv('test', process.cwd(), '').DATABASE_URL_TESTE;
  if (!url) return; // os testes de integração falharão com uma mensagem clara
  const nome = new URL(url).pathname.slice(1);
  if (!/teste/i.test(nome)) {
    throw new Error(`DATABASE_URL_TESTE aponta para «${nome}». Por segurança, o nome da base de dados tem de conter "teste".`);
  }
  execSync('npx prisma db push --force-reset --skip-generate --accept-data-loss', {
    stdio: 'inherit',
    env: { ...process.env, DATABASE_URL: url, DIRECT_URL: url },
  });
}
