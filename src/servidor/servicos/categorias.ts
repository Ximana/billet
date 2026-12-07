import 'server-only';
import type { Categoria } from '@/tipos';
import { normalizar } from '@/utilitarios/formatar';
import { bd } from '../bd';

const consulta = {
  orderBy: { ordem: 'asc' },
  include: { _count: { select: { eventos: { where: { estado: 'PUBLICADO' } } } } },
} as const;

const paraCategoria = (c: { slug: string; nome: string; gradiente: string; _count: { eventos: number } }): Categoria => ({
  slug: c.slug, nome: c.nome, gradiente: c.gradiente, total: c._count.eventos,
});

export async function listarCategorias(termo = ''): Promise<Categoria[]> {
  const todas = (await bd.categoria.findMany(consulta)).map(paraCategoria);
  const t = normalizar(termo);
  return t ? todas.filter((c) => normalizar(c.nome).includes(t)) : todas;
}

export async function obterCategoria(slug: string): Promise<Categoria | null> {
  const c = await bd.categoria.findUnique({ where: { slug }, include: consulta.include });
  return c ? paraCategoria(c) : null;
}
