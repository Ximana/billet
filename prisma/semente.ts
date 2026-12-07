import { PrismaClient, type Formato } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { categoriasDemo } from './dados-categorias';
import { eventosDemo } from './dados-demo';
import { normalizar } from '../src/utilitarios/formatar';

const bd = new PrismaClient();
const FORMATOS: Record<string, Formato> = { Presencial: 'PRESENCIAL', Online: 'ONLINE', 'Híbrido': 'HIBRIDO' };
const data = (iso: string) => new Date(`${iso}T00:00:00Z`);

async function principal() {
  const palavraPasse = process.env.SEMENTE_PALAVRA_PASSE ?? 'Billet#2027';
  const hash = await bcrypt.hash(palavraPasse, 12);

  const admin = await bd.utilizador.upsert({
    where: { email: 'admin@billetangola.ao' }, update: {},
    create: { nome: 'Administração Billet', email: 'admin@billetangola.ao', contacto: '900000000', palavraPasseHash: hash, papel: 'ADMIN', emailVerificadoEm: new Date() },
  });
  const demo = await bd.utilizador.upsert({
    where: { email: 'paulo@billetangola.ao' }, update: {},
    create: { nome: 'Paulo Ximana', email: 'paulo@billetangola.ao', contacto: '911111111', palavraPasseHash: hash, emailVerificadoEm: new Date() },
  });

  const categorias = new Map<string, string>();
  for (const [ordem, c] of categoriasDemo.entries()) {
    const r = await bd.categoria.upsert({
      where: { slug: c.slug }, update: { nome: c.nome, gradiente: c.gradiente, ordem },
      create: { slug: c.slug, nome: c.nome, gradiente: c.gradiente, ordem },
    });
    categorias.set(c.slug, r.id);
  }

  for (const e of eventosDemo) {
    await bd.evento.upsert({
      where: { slug: e.id }, update: { imagemPrincipal: e.imagem ?? null },
      create: {
        slug: e.id, titulo: e.titulo, local: e.local, formato: FORMATOS[e.formato],
        dataInicio: data(e.dataInicio), dataFim: e.dataFim ? data(e.dataFim) : null, horario: e.horario,
        descricao: e.descricao, palavrasChave: e.palavrasChave, gradiente: e.gradiente, imagemPrincipal: e.imagem ?? null,
        textoPesquisa: normalizar([e.titulo, e.local, e.organizador.nome, ...e.palavrasChave].join(' ')),
        nomeOrganizador: e.organizador.nome, emailOrganizador: e.organizador.email, contactoOrganizador: e.organizador.contacto.replace(/\s/g, ''),
        iban: 'AO06000000000000000000000', estado: 'PUBLICADO', destaque: !!e.destaque,
        categoriaId: categorias.get(e.categoria)!, donoId: e.geridoPeloUtilizador ? demo.id : admin.id,
        tiposIngresso: { create: e.ingressos.map((t) => ({ nome: t.nome, preco: t.preco, lugares: t.lugares, vendidos: t.vendidos })) },
      },
    });
  }
  console.log(`Semente concluída. Contas: admin@billetangola.ao e paulo@billetangola.ao (palavra-passe: ${palavraPasse})`);
}

principal().finally(() => bd.$disconnect());
