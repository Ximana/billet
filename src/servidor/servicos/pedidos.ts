import 'server-only';
import type { Prisma } from '@prisma/client';
import { bd } from '../bd';
import { invalidarEvento } from '../cache/invalidar';
import { ErroAplicacao, conflito, naoEncontrado } from '../erros';
import { gerarCodigoIngresso } from './ingressos';
import { criarDevolucao } from './anulacoes';
import { eventoTerminado } from './eventos';
import { comissaoIngressos, prazoExpressMinutos } from '../pagamentos/config';
import { notificarCompra, notificarReembolsoPendente } from './notificacoes';

export const incluirItens = { itens: { include: { tipoIngresso: { select: { evento: { select: { slug: true } } } } } } } as const;
type PedidoComItens = {
  id: string;
  itens: { quantidade: number; tipoIngressoId: string; tipoIngresso: { evento: { slug: string } } }[];
};

const refrescarEventos = (slugs: Iterable<string>) => { for (const s of new Set(slugs)) invalidarEvento(s); };

/** Marca um pedido pendente como expirado e devolve os lugares ao stock, dentro de uma transacção já aberta. */
export async function expirarNaTransaccao(tx: Prisma.TransactionClient, p: PedidoComItens): Promise<boolean> {
  const r = await tx.pedido.updateMany({ where: { id: p.id, estado: 'PENDENTE' }, data: { estado: 'EXPIRADO' } });
  if (r.count === 0) return false; // outro processo já tratou deste pedido
  for (const i of p.itens) {
    await tx.$executeRaw`UPDATE "TipoIngresso" SET "reservados" = GREATEST("reservados" - ${i.quantidade}, 0) WHERE "id" = ${i.tipoIngressoId}`;
  }
  await tx.pagamento.updateMany({ where: { pedidoId: p.id, estado: 'PENDENTE' }, data: { estado: 'EXPIRADO' } });
  return true;
}

async function expirarPedido(p: PedidoComItens) {
  const feito = await bd.$transaction((tx) => expirarNaTransaccao(tx, p));
  if (feito) refrescarEventos(p.itens.map((i) => i.tipoIngresso.evento.slug));
}

/**
 * Cada conta só tem uma reserva pendente por evento: sem isto, uma conta podia esgotar a lotação sem pagar.
 * A reserva anterior fica EXPIRADO (e não CANCELADO), para que um pagamento que ainda chegue seja honrado.
 */
async function substituirReservas(tx: Prisma.TransactionClient, utilizadorId: string, eventoIds: string[]) {
  // Serializa pedidos simultâneos da mesma conta até ao fim da transacção.
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${utilizadorId}))`;
  const anteriores = await tx.pedido.findMany({
    where: { utilizadorId, estado: 'PENDENTE', porta: false, itens: { some: { tipoIngresso: { eventoId: { in: eventoIds } } } } },
    include: incluirItens,
  });
  for (const p of anteriores) await expirarNaTransaccao(tx, p);
}

/** Devolve ao stock as reservas de todos os pedidos cujo prazo terminou (tarefa agendada e início de cada compra). */
export async function libertarPedidosExpirados() {
  const expirados = await bd.pedido.findMany({ where: { estado: 'PENDENTE', expiraEm: { lt: new Date() } }, include: incluirItens });
  for (const p of expirados) await expirarPedido(p);
}

/** Versão barata para o caminho quente (consultas de pagamento a cada poucos segundos): só olha para UM pedido. */
export async function expirarSeVencido(pedidoId: string) {
  const p = await bd.pedido.findFirst({ where: { id: pedidoId, estado: 'PENDENTE', expiraEm: { lt: new Date() } }, include: incluirItens });
  if (p) await expirarPedido(p);
}

interface ItemPedido { eventoId: string; tipoId: string; quantidade: number }

interface OpcoesPedido {
  /** Versão dos termos aceite pelo comprador. */
  termos?: string;
  /** Venda à porta: o pedido é do organizador, não exige vendas abertas e ignora o limite por compra. */
  porta?: { operadorEhAdmin: boolean; email?: string; contacto?: string };
}

/** Cria o pedido e reserva os lugares de forma atómica. Os preços vêm sempre da base de dados. */
export async function criarPedido(utilizadorId: string, itens: ItemPedido[], opcoes: OpcoesPedido = {}) {
  await libertarPedidosExpirados();

  const agrupados = new Map<string, ItemPedido>();
  for (const i of itens) {
    const a = agrupados.get(i.tipoId);
    if (a) a.quantidade += i.quantidade;
    else agrupados.set(i.tipoId, { ...i });
  }
  const lista = [...agrupados.values()];

  const tipos = await bd.tipoIngresso.findMany({ where: { id: { in: lista.map((i) => i.tipoId) } }, include: { evento: { include: { sessoes: true } } } });
  const resolvidos = lista.map((i) => {
    const tipo = tipos.find((t) => t.id === i.tipoId && t.evento.slug === i.eventoId);
    if (!tipo) throw naoEncontrado('Um dos ingressos já não está disponível.');
    if (tipo.evento.estado !== 'PUBLICADO') throw conflito(`O evento «${tipo.evento.titulo}» não está disponível.`);
    if (opcoes.porta && tipo.evento.donoId !== utilizadorId && !opcoes.porta.operadorEhAdmin) throw naoEncontrado('Um dos ingressos já não está disponível.');
    if (eventoTerminado(tipo.evento.sessoes, tipo.evento.dataFim ?? tipo.evento.dataInicio)) throw conflito(`O evento «${tipo.evento.titulo}» já terminou.`);
    if (!opcoes.porta && tipo.evento.vendasEncerradas) throw conflito(`As vendas de «${tipo.evento.titulo}» estão encerradas.`);
    if (!opcoes.porta && i.quantidade > tipo.limiteCompra) throw new ErroAplicacao(`Máximo de ${tipo.limiteCompra} ingressos «${tipo.nome}» por compra.`, 422);
    return { tipo, quantidade: i.quantidade };
  });

  const pedido = await bd.$transaction(async (tx) => {
    // As vendas à porta ficam de fora: o operador tem várias em simultâneo.
    if (!opcoes.porta) await substituirReservas(tx, utilizadorId, [...new Set(resolvidos.map((r) => r.tipo.eventoId))]);
    for (const { tipo, quantidade } of resolvidos) {
      const n = await tx.$executeRaw`UPDATE "TipoIngresso" SET "reservados" = "reservados" + ${quantidade}
        WHERE "id" = ${tipo.id} AND "lugares" - "vendidos" - "oferecidos" - "reservados" >= ${quantidade}`;
      if (n === 0) throw conflito(`Já não há lugares suficientes para «${tipo.nome}» em ${tipo.evento.titulo}.`);
    }
    const total = resolvidos.reduce((s, r) => s + r.tipo.preco * r.quantidade, 0);
    // Os ingressos gratuitos não passam pelo pagamento: o limite por compra passa a ser por conta.
    if (!opcoes.porta) {
      for (const { tipo, quantidade } of resolvidos.filter((r) => r.tipo.preco === 0)) {
        // Conta pelo comprador e não pelo dono actual: transferir ingressos não devolve o direito a pedir mais.
        const jaTem = await tx.ingresso.count({ where: { pedido: { utilizadorId, porta: false }, tipoIngressoId: tipo.id, origem: 'COMPRA' } });
        if (jaTem + quantidade > tipo.limiteCompra) throw new ErroAplicacao(`Máximo de ${tipo.limiteCompra} ingressos gratuitos «${tipo.nome}» por conta.`, 422);
      }
    }
    const criado = await tx.pedido.create({
      data: {
        utilizadorId, total, expiraEm: new Date(Date.now() + prazoExpressMinutos() * 60_000),
        ...(opcoes.termos && { termosVersao: opcoes.termos, termosAceitesEm: new Date() }),
        ...(opcoes.porta && { porta: true, emailComprador: opcoes.porta.email ?? null, contactoComprador: opcoes.porta.contacto ?? null }),
        itens: { create: resolvidos.map((r) => ({ tipoIngressoId: r.tipo.id, quantidade: r.quantidade, precoUnitario: r.tipo.preco, comissaoPercentagem: comissaoIngressos() })) },
      },
    });
    return { id: criado.id, total: criado.total, expiraEm: criado.expiraEm.toISOString() };
  });
  refrescarEventos(resolvidos.map((r) => r.tipo.evento.slug));
  return pedido;
}

class EsgotadoTardio extends Error {}

/**
 * Marca o pedido como pago e emite os ingressos. Idempotente (webhook e consulta podem chegar em simultâneo).
 * Se a confirmação chegar depois de a reserva expirar e já não houver lugares, o pedido fica em REEMBOLSAR.
 */
export async function confirmarPedido(pedidoId: string) {
  let emitido = false;
  let slugs: string[] = [];
  try {
    await bd.$transaction(async (tx) => {
      const pedido = await tx.pedido.findUnique({
        where: { id: pedidoId },
        include: { itens: { include: { tipoIngresso: { include: { evento: { select: { slug: true, estado: true } } } } } } },
      });
      if (!pedido || pedido.estado === 'PAGO' || pedido.estado === 'REEMBOLSAR') return;
      if (pedido.estado === 'CANCELADO') return;
      const r = await tx.pedido.updateMany({ where: { id: pedidoId, estado: pedido.estado }, data: { estado: 'PAGO' } });
      if (r.count === 0) return;
      const reservado = pedido.estado === 'PENDENTE';

      // Pago depois de o evento ser cancelado: não há ingressos, o valor fica a devolver.
      const cancelados = pedido.itens.filter((i) => i.tipoIngresso.evento.estado === 'CANCELADO');
      for (const i of cancelados) {
        await tx.itemPedido.update({ where: { id: i.id }, data: { devolvidos: i.quantidade } });
        await criarDevolucao(tx, pedido.id, i.tipoIngresso.eventoId, i.quantidade * i.precoUnitario, 'Pago depois do cancelamento do evento');
        if (reservado) await tx.$executeRaw`UPDATE "TipoIngresso" SET "reservados" = GREATEST("reservados" - ${i.quantidade}, 0) WHERE "id" = ${i.tipoIngressoId}`;
      }
      const validos = pedido.itens.filter((i) => !cancelados.includes(i));
      for (const i of validos) {
        const q = i.quantidade;
        const n = reservado
          ? await tx.$executeRaw`UPDATE "TipoIngresso" SET "reservados" = GREATEST("reservados" - ${q}, 0), "vendidos" = "vendidos" + ${q} WHERE "id" = ${i.tipoIngressoId}`
          : await tx.$executeRaw`UPDATE "TipoIngresso" SET "vendidos" = "vendidos" + ${q}
              WHERE "id" = ${i.tipoIngressoId} AND "lugares" - "vendidos" - "oferecidos" - "reservados" >= ${q}`;
        if (n === 0) throw new EsgotadoTardio();
      }
      await tx.ingresso.createMany({
        data: validos.flatMap((i) => Array.from({ length: i.quantidade }, () => ({
          codigo: gerarCodigoIngresso(), eventoId: i.tipoIngresso.eventoId, tipoIngressoId: i.tipoIngressoId,
          // À porta os ingressos não ficam na conta do organizador: quem os tem é quem os apresenta.
          utilizadorId: pedido.porta ? null : pedido.utilizadorId, pedidoId: pedido.id, origem: pedido.porta ? 'PORTA' as const : 'COMPRA' as const,
        }))),
      });
      slugs = pedido.itens.map((i) => i.tipoIngresso.evento.slug);
      emitido = true;
    });
  } catch (e) {
    if (!(e instanceof EsgotadoTardio)) throw e;
    const r = await bd.pedido.updateMany({ where: { id: pedidoId, estado: { in: ['PENDENTE', 'EXPIRADO'] } }, data: { estado: 'REEMBOLSAR' } });
    if (r.count === 0) return;
    console.warn(`[pedidos] Pedido ${pedidoId} pago após expirar e sem lugares: requer reembolso.`);
    await notificarReembolsoPendente(pedidoId);
    return;
  }
  if (emitido) {
    refrescarEventos(slugs);
    await notificarCompra(pedidoId);
  }
}
