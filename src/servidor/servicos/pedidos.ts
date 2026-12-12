import 'server-only';
import { bd } from '../bd';
import { invalidarEvento } from '../cache/invalidar';
import { ErroAplicacao, conflito, naoEncontrado } from '../erros';
import { gerarCodigoIngresso } from './ingressos';
import { notificarCompra, notificarReembolsoPendente } from './notificacoes';

const MINUTOS_RESERVA = 10;

const incluirItens = { itens: { include: { tipoIngresso: { select: { evento: { select: { slug: true } } } } } } } as const;
type PedidoComItens = {
  id: string;
  itens: { quantidade: number; tipoIngressoId: string; tipoIngresso: { evento: { slug: string } } }[];
};

const refrescarEventos = (slugs: Iterable<string>) => { for (const s of new Set(slugs)) invalidarEvento(s); };

async function expirarPedido(p: PedidoComItens) {
  const feito = await bd.$transaction(async (tx) => {
    const r = await tx.pedido.updateMany({ where: { id: p.id, estado: 'PENDENTE' }, data: { estado: 'EXPIRADO' } });
    if (r.count === 0) return false; // outro processo já tratou deste pedido
    for (const i of p.itens) {
      await tx.$executeRaw`UPDATE "TipoIngresso" SET "reservados" = GREATEST("reservados" - ${i.quantidade}, 0) WHERE "id" = ${i.tipoIngressoId}`;
    }
    await tx.pagamento.updateMany({ where: { pedidoId: p.id, estado: 'PENDENTE' }, data: { estado: 'EXPIRADO' } });
    return true;
  });
  if (feito) refrescarEventos(p.itens.map((i) => i.tipoIngresso.evento.slug));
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

  const tipos = await bd.tipoIngresso.findMany({ where: { id: { in: lista.map((i) => i.tipoId) } }, include: { evento: true } });
  const resolvidos = lista.map((i) => {
    const tipo = tipos.find((t) => t.id === i.tipoId && t.evento.slug === i.eventoId);
    if (!tipo) throw naoEncontrado('Um dos ingressos já não está disponível.');
    if (tipo.evento.estado !== 'PUBLICADO') throw conflito(`O evento «${tipo.evento.titulo}» não está disponível.`);
    if (opcoes.porta && tipo.evento.donoId !== utilizadorId && !opcoes.porta.operadorEhAdmin) throw naoEncontrado('Um dos ingressos já não está disponível.');
    if (!opcoes.porta && tipo.evento.vendasEncerradas) throw conflito(`As vendas de «${tipo.evento.titulo}» estão encerradas.`);
    if (!opcoes.porta && i.quantidade > tipo.limiteCompra) throw new ErroAplicacao(`Máximo de ${tipo.limiteCompra} ingressos «${tipo.nome}» por compra.`, 422);
    return { tipo, quantidade: i.quantidade };
  });

  const pedido = await bd.$transaction(async (tx) => {
    for (const { tipo, quantidade } of resolvidos) {
      const n = await tx.$executeRaw`UPDATE "TipoIngresso" SET "reservados" = "reservados" + ${quantidade}
        WHERE "id" = ${tipo.id} AND "lugares" - "vendidos" - "oferecidos" - "reservados" >= ${quantidade}`;
      if (n === 0) throw conflito(`Já não há lugares suficientes para «${tipo.nome}» em ${tipo.evento.titulo}.`);
    }
    const total = resolvidos.reduce((s, r) => s + r.tipo.preco * r.quantidade, 0);
    const criado = await tx.pedido.create({
      data: {
        utilizadorId, total, expiraEm: new Date(Date.now() + MINUTOS_RESERVA * 60_000),
        ...(opcoes.porta && { porta: true, emailComprador: opcoes.porta.email ?? null, contactoComprador: opcoes.porta.contacto ?? null }),
        itens: { create: resolvidos.map((r) => ({ tipoIngressoId: r.tipo.id, quantidade: r.quantidade, precoUnitario: r.tipo.preco })) },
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
        include: { itens: { include: { tipoIngresso: { include: { evento: { select: { slug: true } } } } } } },
      });
      if (!pedido || pedido.estado === 'PAGO' || pedido.estado === 'REEMBOLSAR') return;
      if (pedido.estado === 'CANCELADO') return;
      const r = await tx.pedido.updateMany({ where: { id: pedidoId, estado: pedido.estado }, data: { estado: 'PAGO' } });
      if (r.count === 0) return;
      const reservado = pedido.estado === 'PENDENTE';

      for (const i of pedido.itens) {
        const q = i.quantidade;
        const n = reservado
          ? await tx.$executeRaw`UPDATE "TipoIngresso" SET "reservados" = GREATEST("reservados" - ${q}, 0), "vendidos" = "vendidos" + ${q} WHERE "id" = ${i.tipoIngressoId}`
          : await tx.$executeRaw`UPDATE "TipoIngresso" SET "vendidos" = "vendidos" + ${q}
              WHERE "id" = ${i.tipoIngressoId} AND "lugares" - "vendidos" - "oferecidos" - "reservados" >= ${q}`;
        if (n === 0) throw new EsgotadoTardio();
      }
      await tx.ingresso.createMany({
        data: pedido.itens.flatMap((i) => Array.from({ length: i.quantidade }, () => ({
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
    await bd.pedido.update({ where: { id: pedidoId }, data: { estado: 'REEMBOLSAR' } });
    console.warn(`[pedidos] Pedido ${pedidoId} pago após expirar e sem lugares: requer reembolso.`);
    await notificarReembolsoPendente(pedidoId);
    return;
  }
  if (emitido) {
    refrescarEventos(slugs);
    await notificarCompra(pedidoId);
  }
}
