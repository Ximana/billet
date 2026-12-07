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
      titulo: i.evento.titulo, tipo: i.tipoIngresso.nome, codigo: i.codigo, local: i.evento.local, horario: i.evento.horario,
      periodo: formatarPeriodoExtenso(i.evento.dataInicio.toISOString().slice(0, 10), i.evento.dataFim?.toISOString().slice(0, 10)),
      qrBase64: (await QRCode.toDataURL(i.codigo, { margin: 1, width: 240 })).split(',')[1],
    })));
    await enviarEmail(pedido.utilizador.email, modelos.confirmacaoCompra({ nome: pedido.utilizador.nome, total: pedido.total, ingressos }));
  } catch (e) {
    console.error('[notificacoes] compra', e);
  }
}

export async function notificarReembolsoPendente(pedidoId: string) {
  try {
    const p = await bd.pedido.findUnique({ where: { id: pedidoId }, include: { utilizador: true } });
    if (p) await enviarEmail(p.utilizador.email, modelos.reembolsoPendente({ nome: p.utilizador.nome, total: p.total }));
  } catch (e) {
    console.error('[notificacoes] reembolso pendente', e);
  }
}
