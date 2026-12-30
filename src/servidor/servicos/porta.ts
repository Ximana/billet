import 'server-only';
import { agoraEmLuanda } from '../relatorios/formato';
import { bd } from '../bd';
import { invalidarEvento } from '../cache/invalidar';
import { conflito, naoEncontrado } from '../erros';
import { criarPedido } from './pedidos';

type Operador = { id: string; papel: string };

async function eventoDoOperador(operador: Operador, eventoId: string) {
  const e = await bd.evento.findFirst({ where: { OR: [{ id: eventoId }, { slug: eventoId }] }, select: { id: true, slug: true, donoId: true, estado: true, titulo: true } });
  if (!e || (e.donoId !== operador.id && operador.papel !== 'ADMIN')) throw naoEncontrado('Evento não encontrado.');
  return e;
}

/** Cria o pedido de uma venda à porta e reserva os lugares. O pagamento segue o fluxo normal (Multicaixa Express ou Referência). */
export async function iniciarVendaPorta(operador: Operador, eventoId: string, d: { tipoId: string; quantidade: number; email?: string; contacto?: string }) {
  const e = await eventoDoOperador(operador, eventoId);
  if (e.estado !== 'PUBLICADO') throw conflito('Só pode vender à porta eventos publicados.');
  return criarPedido(operador.id, [{ eventoId: e.slug, tipoId: d.tipoId, quantidade: d.quantidade }], {
    porta: { operadorEhAdmin: operador.papel === 'ADMIN', email: d.email, contacto: d.contacto },
  });
}

async function pedidoDaPorta(operador: Operador, eventoId: string, pedidoId: string) {
  const e = await eventoDoOperador(operador, eventoId);
  const p = await bd.pedido.findFirst({
    where: { id: pedidoId, porta: true, itens: { some: { tipoIngresso: { eventoId: e.id } } } },
    include: { ingressos: { include: { tipoIngresso: true }, orderBy: { criadoEm: 'asc' } } },
  });
  if (!p) throw naoEncontrado('Venda não encontrada.');
  return { e, p };
}

/** Estado da venda: enquanto não houver pagamento confirmado não há ingressos (nem QR). */
export async function obterVendaPorta(operador: Operador, eventoId: string, pedidoId: string) {
  const { p } = await pedidoDaPorta(operador, eventoId, pedidoId);
  return {
    pedidoId: p.id, estado: p.estado, total: p.total, email: p.emailComprador ?? undefined, contacto: p.contactoComprador ?? undefined,
    ingressos: p.ingressos.map((i) => ({ codigo: i.codigo, tipo: i.tipoIngresso.nome, usado: !!i.usadoEm })),
  };
}

/** «Entrar agora»: o comprador entra de imediato e os QR desta venda deixam de ser válidos. */
export async function entrarVendaPorta(operador: Operador, eventoId: string, pedidoId: string) {
  const { e, p } = await pedidoDaPorta(operador, eventoId, pedidoId);
  if (p.estado !== 'PAGO') throw conflito('O pagamento ainda não foi confirmado.');
  const hoje = agoraEmLuanda().isoData;
  const sessoes = await bd.sessaoEvento.findMany({ where: { eventoId: e.id }, select: { data: true } });
  if (sessoes.length && !sessoes.some((s) => s.data.toISOString().slice(0, 10) === hoje)) throw conflito('Hoje não é dia deste evento.');
  const ingressos = await bd.ingresso.findMany({ where: { pedidoId: p.id, anuladoEm: null }, select: { id: true } });
  const r = await bd.entradaIngresso.createMany({ data: ingressos.map((i) => ({ ingressoId: i.id, dia: hoje })), skipDuplicates: true });
  if (r.count === 0) throw conflito('Estes ingressos já foram utilizados.');
  await bd.ingresso.updateMany({ where: { id: { in: ingressos.map((i) => i.id) }, usadoEm: null }, data: { usadoEm: new Date() } });
  invalidarEvento(e.slug);
  return { entraram: r.count };
}
