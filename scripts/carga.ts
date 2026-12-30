/**
 * Teste de carga da compra de um evento muito procurado: muitas pessoas ao mesmo tempo, poucos lugares.
 *   npm run build && npm start            (noutro terminal, com PERMITIR_PAGAMENTOS_SIMULADOS="true")
 *   npm run carga -- [compradores=200] [lugares=50]
 * Só corre contra uma base de dados e um servidor LOCAIS: cria contas, um evento e pedidos de ensaio.
 */
import { loadEnvConfig } from '@next/env';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

loadEnvConfig(process.cwd(), false);
const base = process.env.APP_URL ?? 'http://localhost:3000';
const local = (u: string) => ['localhost', '127.0.0.1'].includes(new URL(u).hostname);
const PALAVRA_PASSE = 'Carga#2027ensaio';

async function principal() {
  const compradores = Number(process.argv[2] ?? 200);
  const lugares = Number(process.argv[3] ?? 50);
  if (![compradores, lugares].every((n) => Number.isInteger(n) && n > 0)) throw new Error('Uso: npm run carga -- [compradores] [lugares]');
  if (!process.env.DATABASE_URL || !local(process.env.DATABASE_URL) || !local(base)) {
    throw new Error('Por segurança, DATABASE_URL e APP_URL têm de ser locais.');
  }
  const bd = new PrismaClient();
  const marca = Date.now();
  try {
    const hash = await bcrypt.hash(PALAVRA_PASSE, 10);
    const emails = Array.from({ length: compradores }, (_, i) => `carga-${marca}-${i}@ensaio.teste`);
    await bd.utilizador.createMany({ data: emails.map((email) => ({ nome: 'Comprador de carga', email, contacto: '923456789', palavraPasseHash: hash, emailVerificadoEm: new Date() })) });
    const categoria = await bd.categoria.findFirstOrThrow();
    const dono = await bd.utilizador.findUniqueOrThrow({ where: { email: emails[0] } });
    const amanha = new Date(Date.now() + 86_400_000);
    const evento = await bd.evento.create({
      data: {
        slug: `carga-${marca}`, titulo: `Carga ${marca}`, local: 'Ensaio', formato: 'PRESENCIAL', categoriaId: categoria.id,
        dataInicio: amanha, horario: '20h00', descricao: 'Evento de ensaio de carga.', imagemPrincipal: '/imagens/eventos/business-summit.jpg',
        nomeOrganizador: 'Ensaio', emailOrganizador: emails[0], contactoOrganizador: '923456789', iban: 'AO06000600000100037131174',
        textoPesquisa: 'carga', gradiente: categoria.gradiente, estado: 'PUBLICADO', donoId: dono.id,
        tiposIngresso: { create: { nome: 'Normal', preco: 5000, lugares } },
      },
      include: { tiposIngresso: true },
    });
    const tipoId = evento.tiposIngresso[0].id;

    // Cada comprador tem o seu endereço, para o limite de tentativas por IP não falsear o ensaio.
    const cabecalhos = (i: number) => ({ 'content-type': 'application/json', origin: new URL(base).origin, 'x-forwarded-for': `10.${(i >> 16) & 255}.${(i >> 8) & 255}.${i & 255}` });
    const cookies: string[] = [];
    for (let i = 0; i < compradores; i += 10) {
      await Promise.all(emails.slice(i, i + 10).map(async (email, k) => {
        const r = await fetch(`${base}/api/auth/entrar`, { method: 'POST', headers: cabecalhos(i + k), body: JSON.stringify({ email, palavraPasse: PALAVRA_PASSE }) });
        if (!r.ok) throw new Error(`Início de sessão falhou (${r.status}).`);
        cookies[i + k] = r.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
      }));
    }

    console.log(`${compradores} compradores a pedir 1 ingresso ao mesmo tempo; ${lugares} lugares.`);
    const inicio = performance.now();
    const respostas = await Promise.all(cookies.map(async (cookie, i) => {
      const t = performance.now();
      try {
        const r = await fetch(`${base}/api/pedidos`, {
          method: 'POST', headers: { ...cabecalhos(i), cookie },
          body: JSON.stringify({ aceitaTermos: true, itens: [{ eventoId: evento.slug, tipoId, quantidade: 1 }] }),
          signal: AbortSignal.timeout(60_000),
        });
        await r.arrayBuffer();
        return { estado: r.status, ms: performance.now() - t };
      } catch {
        return { estado: 0, ms: performance.now() - t };
      }
    }));
    const total = (performance.now() - inicio) / 1000;

    const contagem: Record<number, number> = {};
    for (const r of respostas) contagem[r.estado] = (contagem[r.estado] ?? 0) + 1;
    const tempos = respostas.map((r) => r.ms).sort((a, b) => a - b);
    const percentil = (p: number) => Math.round(tempos[Math.min(tempos.length - 1, Math.floor(tempos.length * p))]);
    const tipo = await bd.tipoIngresso.findUniqueOrThrow({ where: { id: tipoId } });
    const ocupados = tipo.vendidos + tipo.reservados;

    console.log('Respostas por código:', contagem);
    console.log(`Tempo total ${total.toFixed(1)} s · mediana ${percentil(0.5)} ms · p95 ${percentil(0.95)} ms · máximo ${percentil(1)} ms`);
    console.log(`Lugares ocupados: ${ocupados} de ${lugares}; pedidos aceites: ${contagem[201] ?? 0}`);

    const erros = respostas.filter((r) => r.estado === 0 || r.estado >= 500).length;
    const bem = ocupados <= lugares && ocupados === (contagem[201] ?? 0) && erros === 0;
    console.log(bem ? 'OK: sem vendas acima da lotação e sem erros.' : `FALHOU: verifique a lotação e os ${erros} erros.`);
    if (!bem) process.exitCode = 1;
  } finally {
    await bd.$disconnect();
  }
}

principal().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
