import 'server-only';
import type { Categoria } from '@/tipos';
import { normalizar } from '@/utilitarios/formatar';
import { bd } from '../bd';

type LinhaCategoria = { slug: string; nome: string; gradiente: string };

/** Eventos publicados por categoria. Um evento conta em cada categoria que tenha numa das suas sessões (uma vez só por categoria). */
async function contarEventos(): Promise<Map<string, number>> {
  const linhas = await bd.$queryRaw<{ categoriaId: string; total: bigint }[]>`
    SELECT s."categoriaId", COUNT(DISTINCT s."eventoId") AS total
    FROM "SessaoEvento" s JOIN "Evento" e ON e."id" = s."eventoId"
    WHERE e."estado" = 'PUBLICADO'
    GROUP BY s."categoriaId"`;
  return new Map(linhas.map((l) => [l.categoriaId, Number(l.total)]));
}

const paraCategoria = (c: LinhaCategoria, total: number): Categoria => ({ slug: c.slug, nome: c.nome, gradiente: c.gradiente, total });

export async function listarCategorias(termo = ''): Promise<Categoria[]> {
  const [categorias, totais] = await Promise.all([bd.categoria.findMany({ orderBy: { ordem: 'asc' } }), contarEventos()]);
  const todas = categorias.map((c) => paraCategoria(c, totais.get(c.id) ?? 0));
  const t = normalizar(termo);
  return t ? todas.filter((c) => normalizar(c.nome).includes(t)) : todas;
}

export async function obterCategoria(slug: string): Promise<Categoria | null> {
  const c = await bd.categoria.findUnique({ where: { slug } });
  if (!c) return null;
  const total = await bd.evento.count({ where: { estado: 'PUBLICADO', sessoes: { some: { categoriaId: c.id } } } });
  return paraCategoria(c, total);
}
