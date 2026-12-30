import 'server-only';
import { normalizar } from '@/utilitarios/formatar';
import { bd } from '../bd';
import { conflito, naoEncontrado } from '../erros';
import { invalidarCatalogo } from '../cache/invalidar';

const slugDe = (nome: string) => normalizar(nome).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

export async function listarCategoriasAdmin() {
  const l = await bd.categoria.findMany({ orderBy: [{ ordem: 'asc' }, { nome: 'asc' }], include: { _count: { select: { eventos: true, sessoes: true, campanhas: true } } } });
  return l.map((c) => ({ id: c.id, nome: c.nome, slug: c.slug, gradiente: c.gradiente, usada: c._count.eventos + c._count.sessoes + c._count.campanhas > 0 }));
}

export async function guardarCategoria(d: { id?: string; nome: string; gradiente: string }) {
  const slug = slugDe(d.nome);
  if (!slug) throw conflito('Indique o nome da categoria.');
  const outra = await bd.categoria.findFirst({ where: { OR: [{ slug }, { nome: d.nome }], ...(d.id && { NOT: { id: d.id } }) } });
  if (outra) throw conflito('Já existe uma categoria com esse nome.');
  // O endereço (slug) não muda ao editar, para não partir ligações.
  if (d.id) await bd.categoria.update({ where: { id: d.id }, data: { nome: d.nome, gradiente: d.gradiente } });
  else await bd.categoria.create({ data: { nome: d.nome, gradiente: d.gradiente, slug, ordem: ((await bd.categoria.aggregate({ _max: { ordem: true } }))._max.ordem ?? 0) + 1 } });
  invalidarCatalogo(slug);
}

export async function moverCategoria(id: string, sentido: -1 | 1) {
  const l = await listarCategoriasAdmin();
  const i = l.findIndex((c) => c.id === id);
  if (i < 0) throw naoEncontrado('Categoria não encontrada.');
  const j = i + sentido;
  if (j < 0 || j >= l.length) return;
  [l[i], l[j]] = [l[j], l[i]];
  await bd.$transaction(l.map((c, ordem) => bd.categoria.update({ where: { id: c.id }, data: { ordem } })));
  invalidarCatalogo(id);
}

export async function apagarCategoria(id: string) {
  const c = (await listarCategoriasAdmin()).find((x) => x.id === id);
  if (!c) throw naoEncontrado('Categoria não encontrada.');
  if (c.usada) throw conflito('Esta categoria tem eventos ou campanhas: não pode ser apagada.');
  await bd.categoria.delete({ where: { id } });
  invalidarCatalogo(c.slug);
}
