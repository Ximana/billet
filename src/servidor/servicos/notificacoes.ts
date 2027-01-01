import 'server-only';
import QRCode from 'qrcode';
import { formatarPeriodoExtenso } from '@/utilitarios/formatar';
import { bd } from '../bd';
import { enviarEmail, modelos } from '../email';

/** Email com os ingressos (e QR) depois de um pagamento confirmado. Falhas aqui nunca afectam a compra. */
export async function notificarCompra(pedidoId: string) {
  try {
    const pedido = await bd.pedido.findUnique({
      where: { id: pedidoId },
      include: { utilizador: true, ingressos: { include: { evento: true, tipoIngresso: true }, orderBy: { criadoEm: 'asc' } } },
    });
    if (!pedido || pedido.ingressos.length === 0) return;
    const ingressos = await Promise.all(pedido.ingressos.map(async (i) => ({
      ligacaoAcesso: i.evento.ligacaoAcesso, titulo: i.evento.titulo, tipo: i.tipoIngresso.nome, codigo: i.codigo, local: i.evento.local, horario: i.evento.horario,
      inicio: i.evento.dataInicio.toISOString().slice(0, 10), fim: i.evento.dataFim?.toISOString().slice(0, 10),
      qrBase64: (await QRCode.toDataURL(i.codigo, { margin: 1, width: 240 })).split(',')[1],
    })));
    // Vendas à porta: só há email se o organizador o recolheu; nunca vai para a conta do organizador.
    const destino = pedido.porta ? pedido.emailComprador : pedido.utilizador.email;
    if (!destino) return;
    await enviarEmail(destino, (idioma) => modelos.confirmacaoCompra({
      nome: pedido.utilizador.nome, total: pedido.total, porta: pedido.porta,
      ingressos: ingressos.map(({ inicio, fim, ...i }) => ({ ...i, periodo: formatarPeriodoExtenso(inicio, fim, idioma) })),
    }));
  } catch (e) {
    console.error('[notificacoes] compra', e);
  }
}

export async function notificarReembolsoPendente(pedidoId: string) {
  try {
    const p = await bd.pedido.findUnique({ where: { id: pedidoId }, include: { utilizador: true } });
    if (p) await enviarEmail(p.utilizador.email, () => modelos.reembolsoPendente({ nome: p.utilizador.nome, total: p.total }));
  } catch (e) {
    console.error('[notificacoes] reembolso pendente', e);
  }
}

/** Aviso de que um valor recebido vai ser devolvido (pagamento em duplicado ou sem contrapartida). */
export async function notificarDevolucao(u: { nome: string; email: string }, montante: number) {
  try {
    await enviarEmail(u.email, () => modelos.devolucao({ nome: u.nome, total: montante }));
  } catch (e) {
    console.error('[notificacoes] devolução', e);
  }
}
