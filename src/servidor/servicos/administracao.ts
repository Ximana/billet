import 'server-only';
import type { Prisma } from '@prisma/client';
import type { Evento } from '@/tipos';
import { bd } from '../bd';
import { conflito, naoEncontrado, proibido } from '../erros';
import { enviarEmail, modelos, reenviarEmail } from '../email';
import { invalidarCatalogo } from '../cache/invalidar';
import { incluirEvento, paraEvento } from './eventos';

type EstadoEvento = 'PENDENTE' | 'PUBLICADO' | 'RECUSADO' | 'ARQUIVADO';

// ---------- resumo ----------
export async function contarPendencias() {
  const [eventos, reembolsos, campanhas, influenciadores, lugares] = await Promise.all([
    bd.evento.count({ where: { estado: 'PENDENTE' } }),
    bd.pedido.count({ where: { estado: 'REEMBOLSAR' } }),
    bd.campanha.count({ where: { estado: 'EM_ANALISE' } }),
    bd.influenciador.count({ where: { estado: 'PENDENTE' } }),
    bd.espaco.count({ where: { estado: 'PENDENTE' } }),
  ]);
  return { eventos, reembolsos, campanhas, influenciadores, lugares };
}

export async function obterResumo() {
  const [utilizadores, porEstado, ingressos, receita, pendencias, emailsFalhados] = await Promise.all([
    bd.utilizador.count(),
    bd.evento.groupBy({ by: ['estado'], _count: true }),
    bd.ingresso.count(),
    bd.pedido.aggregate({ where: { estado: { in: ['PAGO', 'REEMBOLSAR'] } }, _sum: { total: true } }),
    contarPendencias(),
    bd.email.count({ where: { estado: 'FALHADO' } }),
  ]);
  const eventos = Object.fromEntries(porEstado.map((g) => [g.estado, g._count])) as Partial<Record<EstadoEvento, number>>;
  return { utilizadores, eventos, ingressos, receita: receita._sum.total ?? 0, pendencias, emailsFalhados };
}

// ---------- eventos ----------
export interface EventoAdmin { evento: Evento; dono: { nome: string; email: string }; iban: string; criadoEm: string }

export async function listarEventosAdmin(estado?: EstadoEvento): Promise<EventoAdmin[]> {
  const eventos = await bd.evento.findMany({
    where: estado ? { estado } : undefined,
    include: { ...incluirEvento, dono: true },
    orderBy: { criadoEm: 'desc' },
    take: 200,
  });
  return eventos.map((e) => ({ evento: paraEvento(e), dono: { nome: e.dono.nome, email: e.dono.email }, iban: e.iban, criadoEm: e.criadoEm.toISOString() }));
}

const TRANSICOES: Record<'PUBLICADO' | 'RECUSADO' | 'ARQUIVADO', EstadoEvento[]> = {
  PUBLICADO: ['PENDENTE', 'RECUSADO', 'ARQUIVADO'],
  RECUSADO: ['PENDENTE'],
  ARQUIVADO: ['PUBLICADO'],
};

export async function decidirEvento(slug: string, decisao: 'PUBLICADO' | 'RECUSADO' | 'ARQUIVADO', motivo?: string) {
  const e = await bd.evento.findUnique({ where: { slug }, include: { dono: true } });
  if (!e) throw naoEncontrado('Evento não encontrado.');
  if (!TRANSICOES[decisao].includes(e.estado)) throw conflito('Esta decisão já não se aplica ao estado actual do evento.');

  const r = await bd.evento.updateMany({
    where: { id: e.id, estado: e.estado },
    data: { estado: decisao, motivoRecusa: decisao === 'RECUSADO' ? motivo : null },
  });
  if (r.count === 0) throw conflito('O evento foi alterado por outra pessoa. Actualize a página.');
  invalidarCatalogo(slug);

  if (decisao !== 'ARQUIVADO' && !(decisao === 'PUBLICADO' && e.estado === 'ARQUIVADO')) {
    await enviarEmail(e.dono.email, () => modelos.eventoDecidido({ nome: e.dono.nome, evento: e.titulo, slug: e.slug, aprovado: decisao === 'PUBLICADO', motivo }));
  }
}

// ---------- reembolsos ----------
export async function listarReembolsos() {
  const pedidos = await bd.pedido.findMany({
    where: { estado: { in: ['REEMBOLSAR', 'REEMBOLSADO'] } },
    include: {
      utilizador: true,
      itens: { include: { tipoIngresso: { include: { evento: true } } } },
      pagamentos: { where: { estado: 'CONFIRMADO' }, take: 1 },
    },
    orderBy: [{ estado: 'asc' }, { criadoEm: 'desc' }],
    take: 200,
  });
  return pedidos.map((p) => ({
    id: p.id, estado: p.estado, total: p.total, criadoEm: p.criadoEm.toISOString(),
    cliente: { nome: p.utilizador.nome, email: p.utilizador.email, contacto: p.utilizador.contacto ?? '' },
    itens: p.itens.map((i) => `${i.quantidade}× ${i.tipoIngresso.nome} — ${i.tipoIngresso.evento.titulo}`),
    pagamento: p.pagamentos[0]
      ? { metodo: p.pagamentos[0].metodo, telemovel: p.pagamentos[0].telemovel ?? undefined, referencia: p.pagamentos[0].referencia ?? undefined, referenciaExterna: p.pagamentos[0].referenciaExterna ?? undefined }
      : null,
  }));
}

/** Regista que o reembolso foi feito (a transferência é feita fora da plataforma). */
export async function marcarReembolsado(pedidoId: string) {
  const p = await bd.pedido.findUnique({ where: { id: pedidoId }, include: { utilizador: true } });
  if (!p) throw naoEncontrado('Pedido não encontrado.');
  const r = await bd.pedido.updateMany({ where: { id: pedidoId, estado: 'REEMBOLSAR' }, data: { estado: 'REEMBOLSADO' } });
  if (r.count === 0) throw conflito('Este pedido não está a aguardar reembolso.');
  await enviarEmail(p.utilizador.email, () => modelos.reembolsoConcluido({ nome: p.utilizador.nome, total: p.total }));
}

// ---------- utilizadores ----------
export async function listarUtilizadores(termo = '') {
  const t = termo.trim();
  const where: Prisma.UtilizadorWhereInput | undefined = t
    ? { OR: [{ nome: { contains: t, mode: 'insensitive' } }, { email: { contains: t, mode: 'insensitive' } }] }
    : undefined;
  const lista = await bd.utilizador.findMany({
    where, orderBy: { criadoEm: 'desc' }, take: 100,
    include: { _count: { select: { ingressos: true, eventos: true } } },
  });
  return lista.map((u) => ({
    id: u.id, nome: u.nome, email: u.email, contacto: u.contacto ?? '', papel: u.papel, emailVerificado: !!u.emailVerificadoEm,
    criadoEm: u.criadoEm.toISOString(), ingressos: u._count.ingressos, eventos: u._count.eventos,
  }));
}

export async function alterarPapel(id: string, papel: 'UTILIZADOR' | 'ADMIN', actorId: string) {
  if (id === actorId) throw proibido('Não pode alterar o seu próprio papel.');
  const r = await bd.utilizador.updateMany({ where: { id }, data: { papel } });
  if (r.count === 0) throw naoEncontrado('Utilizador não encontrado.');
}

// ---------- emails ----------
export async function listarEmails(estado?: 'PENDENTE' | 'A_ENVIAR' | 'ENVIADO' | 'FALHADO') {
  const emails = await bd.email.findMany({
    where: estado ? { estado } : undefined, orderBy: { criadoEm: 'desc' }, take: 100,
    select: { id: true, para: true, assunto: true, estado: true, tentativas: true, erro: true, criadoEm: true, enviadoEm: true },
  });
  return emails.map((e) => ({ ...e, criadoEm: e.criadoEm.toISOString(), enviadoEm: e.enviadoEm?.toISOString() ?? null }));
}

export async function reenviar(id: string) {
  if (!(await bd.email.findUnique({ where: { id }, select: { id: true } }))) throw naoEncontrado('Email não encontrado.');
  return reenviarEmail(id);
}
