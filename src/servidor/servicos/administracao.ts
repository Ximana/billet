import 'server-only';
import { POR_PAGINA_ADMIN, totalPaginas } from '@/utilitarios/paginacao';
import type { Prisma } from '@prisma/client';
import type { Evento } from '@/tipos';
import { bd } from '../bd';
import { conflito, naoEncontrado, proibido } from '../erros';
import { enviarEmail, modelos, reenviarEmail } from '../email';
import { invalidarCatalogo } from '../cache/invalidar';
import { eventoTerminado, incluirEvento, paraEvento } from './eventos';
import { listarDevolucoesDeIngressos, marcarDevolucaoFeita } from './anulacoes';

type EstadoEvento = 'PENDENTE' | 'PUBLICADO' | 'RECUSADO' | 'ARQUIVADO' | 'CANCELADO';

const aDevolver = { reembolsoPedidoEm: { not: null }, reembolsadoEm: null };

// ---------- resumo ----------
export async function contarPendencias() {
  const [eventos, reembolsos, campanhas, influenciadores, lugares] = await Promise.all([
    bd.evento.count({ where: { estado: 'PENDENTE' } }),
    Promise.all([
      bd.pedido.count({ where: { estado: 'REEMBOLSAR' } }),
      bd.pagamento.count({ where: aDevolver }),
      bd.pagamentoPublicidade.count({ where: aDevolver }),
      bd.devolucao.count({ where: { reembolsadoEm: null } }),
    ]).then((n) => n.reduce((s, x) => s + x, 0)),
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
    bd.$queryRaw<{ total: bigint | null }[]>`SELECT SUM((i."quantidade" - i."devolvidos") * i."precoUnitario") AS total
      FROM "ItemPedido" i JOIN "Pedido" p ON p."id" = i."pedidoId" WHERE p."estado" = 'PAGO'`,
    contarPendencias(),
    bd.email.count({ where: { estado: 'FALHADO' } }),
  ]);
  const eventos = Object.fromEntries(porEstado.map((g) => [g.estado, g._count])) as Partial<Record<EstadoEvento, number>>;
  return { utilizadores, eventos, ingressos, receita: Number(receita[0]?.total ?? 0), pendencias, emailsFalhados };
}

// ---------- eventos ----------
export interface EventoAdmin { destaque: boolean; evento: Evento; dono: { nome: string; email: string }; iban: string; criadoEm: string }

export const paginasEventos = async (estado?: EstadoEvento) => totalPaginas(await bd.evento.count({ where: estado ? { estado } : undefined }));

export async function listarEventosAdmin(estado?: EstadoEvento, pagina = 1): Promise<EventoAdmin[]> {
  const eventos = await bd.evento.findMany({
    where: estado ? { estado } : undefined,
    include: { ...incluirEvento, dono: true },
    orderBy: { criadoEm: 'desc' },
    skip: (pagina - 1) * POR_PAGINA_ADMIN, take: POR_PAGINA_ADMIN,
  });
  return eventos.map((e) => ({ evento: paraEvento(e), destaque: e.destaque, dono: { nome: e.dono.nome, email: e.dono.email }, iban: e.iban, criadoEm: e.criadoEm.toISOString() }));
}

const TRANSICOES: Record<'PUBLICADO' | 'RECUSADO' | 'ARQUIVADO', EstadoEvento[]> = {
  PUBLICADO: ['PENDENTE', 'RECUSADO', 'ARQUIVADO'],
  RECUSADO: ['PENDENTE'],
  ARQUIVADO: ['PUBLICADO'],
};

export async function decidirEvento(slug: string, decisao: 'PUBLICADO' | 'RECUSADO' | 'ARQUIVADO', motivo?: string) {
  const e = await bd.evento.findUnique({ where: { slug }, include: { dono: true, sessoes: true } });
  if (!e) throw naoEncontrado('Evento não encontrado.');
  if (!TRANSICOES[decisao].includes(e.estado)) throw conflito('Esta decisão já não se aplica ao estado actual do evento.');

  // Arquivar não avisa nem reembolsa ninguém: com ingressos por usar, o caminho é cancelar.
  if (decisao === 'ARQUIVADO' && !eventoTerminado(e.sessoes, e.dataFim ?? e.dataInicio) && (await bd.ingresso.count({ where: { eventoId: e.id, anuladoEm: null } }))) {
    throw conflito('Este evento tem ingressos válidos. Use «Cancelar evento» para avisar e reembolsar os compradores.');
  }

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

export async function destacarEvento(slug: string, destaque: boolean) {
  const r = await bd.evento.updateMany({ where: { slug, ...(destaque && { estado: 'PUBLICADO' }) }, data: { destaque } });
  if (r.count === 0) throw conflito('Só pode destacar eventos publicados.');
  invalidarCatalogo(slug);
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

/** Pagamentos sem contrapartida (duplicados, tardios, campanhas recusadas). */
export async function listarDevolucoes() {
  const where = { reembolsoPedidoEm: { not: null } };
  const orderBy = [{ reembolsadoEm: { sort: 'asc' as const, nulls: 'first' as const } }, { reembolsoPedidoEm: 'desc' as const }];
  const [ingressos, publicidade] = await Promise.all([
    bd.pagamento.findMany({ where, include: { pedido: { include: { utilizador: true } } }, orderBy, take: 200 }),
    bd.pagamentoPublicidade.findMany({ where, include: { campanha: { include: { dono: true } } }, orderBy, take: 200 }),
  ]);
  const comum = (p: (typeof ingressos)[number] | (typeof publicidade)[number], u: { nome: string; email: string; contacto: string | null }) => ({
    id: p.id, montante: p.montante, metodo: p.metodo, telemovel: p.telemovel ?? undefined, referencia: p.referencia ?? undefined,
    referenciaExterna: p.referenciaExterna ?? undefined, desde: p.reembolsoPedidoEm!.toISOString(), reembolsado: !!p.reembolsadoEm,
    cliente: { nome: u.nome, email: u.email, contacto: u.contacto ?? '' },
  });
  const anulados = (await listarDevolucoesDeIngressos()).map((d) => ({
    id: d.id, montante: d.montante, metodo: null, telemovel: undefined, referencia: undefined, referenciaExterna: undefined,
    desde: d.criadoEm.toISOString(), reembolsado: !!d.reembolsadoEm, origem: 'ANULACAO' as const, descricao: `${d.evento.titulo} — ${d.motivo}`,
    cliente: { nome: d.nome, email: d.email ?? '', contacto: d.contacto ?? '' },
  }));
  return [
    ...anulados,
    ...ingressos.map((p) => ({ ...comum(p, p.pedido.utilizador), origem: 'INGRESSOS' as const, descricao: p.pedidoId })),
    ...publicidade.map((p) => ({ ...comum(p, p.campanha.dono), origem: 'PUBLICIDADE' as const, descricao: p.campanha.titulo })),
  ].sort((a, b) => Number(a.reembolsado) - Number(b.reembolsado) || b.desde.localeCompare(a.desde));
}

export async function marcarDevolvido(origem: 'INGRESSOS' | 'PUBLICIDADE' | 'ANULACAO', id: string) {
  if (origem === 'ANULACAO') return void (await marcarDevolucaoFeita(id));
  const args = { where: { id, ...aDevolver }, data: { reembolsadoEm: new Date() } };
  const r = origem === 'INGRESSOS' ? await bd.pagamento.updateMany(args) : await bd.pagamentoPublicidade.updateMany(args);
  if (r.count === 0) throw conflito('Este pagamento não está a aguardar reembolso.');
  const u = origem === 'INGRESSOS'
    ? await bd.pagamento.findUniqueOrThrow({ where: { id }, include: { pedido: { include: { utilizador: true } } } }).then((p) => ({ ...p.pedido.utilizador, montante: p.montante }))
    : await bd.pagamentoPublicidade.findUniqueOrThrow({ where: { id }, include: { campanha: { include: { dono: true } } } }).then((p) => ({ ...p.campanha.dono, montante: p.montante }));
  await enviarEmail(u.email, () => modelos.reembolsoConcluido({ nome: u.nome, total: u.montante }));
}

// ---------- utilizadores ----------
const filtroUtilizadores = (termo: string): Prisma.UtilizadorWhereInput | undefined => {
  const t = termo.trim();
  return t ? { OR: [{ nome: { contains: t, mode: 'insensitive' } }, { email: { contains: t, mode: 'insensitive' } }] } : undefined;
};
export const paginasUtilizadores = async (termo = '') => totalPaginas(await bd.utilizador.count({ where: filtroUtilizadores(termo) }));

export async function listarUtilizadores(termo = '', pagina = 1) {
  const where = filtroUtilizadores(termo);
  const lista = await bd.utilizador.findMany({
    where, orderBy: { criadoEm: 'desc' }, skip: (pagina - 1) * POR_PAGINA_ADMIN, take: POR_PAGINA_ADMIN,
    include: { _count: { select: { ingressos: true, eventos: true } } },
  });
  return lista.map((u) => ({
    id: u.id, nome: u.nome, email: u.email, contacto: u.contacto ?? '', papel: u.papel, emailVerificado: !!u.emailVerificadoEm,
    criadoEm: u.criadoEm.toISOString(), suspenso: !!u.suspensoEm, verificado: !!u.identidadeVerificadaEm, ingressos: u._count.ingressos, eventos: u._count.eventos,
  }));
}

export async function alterarPapel(id: string, papel: 'UTILIZADOR' | 'ADMIN', actorId: string) {
  if (id === actorId) throw proibido('Não pode alterar o seu próprio papel.');
  const r = await bd.utilizador.updateMany({ where: { id }, data: { papel } });
  if (r.count === 0) throw naoEncontrado('Utilizador não encontrado.');
}

// ---------- emails ----------
export const paginasEmails = async (estado?: 'PENDENTE' | 'A_ENVIAR' | 'ENVIADO' | 'FALHADO') => totalPaginas(await bd.email.count({ where: estado ? { estado } : undefined }));

export async function listarEmails(estado?: 'PENDENTE' | 'A_ENVIAR' | 'ENVIADO' | 'FALHADO', pagina = 1) {
  const emails = await bd.email.findMany({
    where: estado ? { estado } : undefined, orderBy: { criadoEm: 'desc' }, skip: (pagina - 1) * POR_PAGINA_ADMIN, take: POR_PAGINA_ADMIN,
    select: { id: true, para: true, assunto: true, estado: true, tentativas: true, erro: true, criadoEm: true, enviadoEm: true },
  });
  return emails.map((e) => ({ ...e, criadoEm: e.criadoEm.toISOString(), enviadoEm: e.enviadoEm?.toISOString() ?? null }));
}

export async function reenviar(id: string) {
  if (!(await bd.email.findUnique({ where: { id }, select: { id: true } }))) throw naoEncontrado('Email não encontrado.');
  return reenviarEmail(id);
}

/** Bloqueia (ou desbloqueia) uma conta: termina as sessões, pára as vendas dos seus eventos e esconde o que publicou. */
export async function suspenderConta(id: string, suspender: boolean, actorId: string) {
  const u = await bd.utilizador.findUnique({ where: { id } });
  if (!u) throw naoEncontrado('Utilizador não encontrado.');
  if (id === actorId || u.papel === 'ADMIN') throw proibido('Não pode suspender um administrador.');
  if (!suspender) {
    await bd.utilizador.update({ where: { id }, data: { suspensoEm: null } });
    return;
  }
  const eventos = await bd.evento.findMany({ where: { donoId: id, estado: 'PUBLICADO' }, select: { slug: true } });
  const espacos = await bd.espaco.findMany({ where: { donoId: id, estado: { not: 'ARQUIVADO' } }, select: { id: true, estado: true } });
  await bd.$transaction([
    bd.utilizador.update({ where: { id }, data: { suspensoEm: new Date(), sessoesDesde: new Date(), identidadeVerificadaEm: null } }),
    bd.evento.updateMany({ where: { donoId: id, estado: 'PUBLICADO' }, data: { vendasEncerradas: true, destaque: false } }),
    bd.influenciador.updateMany({ where: { utilizadorId: id }, data: { estado: 'SUSPENSO' } }),
    ...espacos.map((e) => bd.espaco.update({ where: { id: e.id }, data: { estado: 'ARQUIVADO', arquivadoDe: e.estado } })),
  ]);
  eventos.forEach((e) => invalidarCatalogo(e.slug));
}

export async function retirarVerificacao(id: string) {
  const r = await bd.utilizador.updateMany({ where: { id }, data: { identidadeVerificadaEm: null } });
  if (r.count === 0) throw naoEncontrado('Utilizador não encontrado.');
}
