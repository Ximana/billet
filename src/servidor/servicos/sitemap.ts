import 'server-only';
import { bd } from '../bd';

/** Páginas públicas criadas pelos utilizadores, para o sitemap. */
export async function listarEnderecosPublicos(): Promise<{ caminho: string; alterado?: Date }[]> {
  const agora = new Date();
  const hoje = new Date(`${agora.toISOString().slice(0, 10)}T00:00:00Z`);
  const [eventos, categorias, espacos, anuncios] = await Promise.all([
    bd.evento.findMany({
      where: { estado: 'PUBLICADO', OR: [{ dataFim: { gte: hoje } }, { dataFim: null, dataInicio: { gte: hoje } }] },
      select: { slug: true, criadoEm: true, alteradoEm: true }, take: 5000,
    }),
    bd.categoria.findMany({ select: { slug: true } }),
    bd.espaco.findMany({ where: { estado: 'PUBLICADO' }, select: { id: true, actualizadoEm: true }, take: 2000 }),
    bd.campanha.findMany({ where: { estado: 'ACTIVA', activaAte: { gt: agora }, dataFim: { gte: hoje } }, select: { id: true }, take: 500 }),
  ]);
  return [
    ...eventos.map((e) => ({ caminho: `/evento/${e.slug}`, alterado: e.alteradoEm ?? e.criadoEm })),
    ...categorias.map((c) => ({ caminho: `/categorias/${c.slug}` })),
    ...espacos.map((e) => ({ caminho: `/lugares/${e.id}`, alterado: e.actualizadoEm })),
    ...anuncios.map((a) => ({ caminho: `/anuncios/${a.id}` })),
  ];
}
