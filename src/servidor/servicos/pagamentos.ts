import 'server-only';
import type { Pagamento as PagamentoBD } from '@prisma/client';
import type { MetodoPagamento, Pagamento } from '@/tipos';
import { bd } from '../bd';
import { conflito, naoEncontrado } from '../erros';
import { obterFornecedor, type EstadoExterno } from '../pagamentos/fornecedor';
import { confirmarPedido, expirarSeVencido } from './pedidos';
import { aplicarWebhookPublicidade } from './pagamentosPublicidade';

const paraPagamento = (p: PagamentoBD): Pagamento => ({
  id: p.id, metodo: p.metodo, estado: p.estado, montante: p.montante, expiraEm: p.expiraEm.toISOString(),
  entidade: p.entidade ?? undefined, referencia: p.referencia ?? undefined,
});

type Dados = { pedidoId: string } & ({ metodo: 'MULTICAIXA_EXPRESS'; telemovel: string } | { metodo: 'REFERENCIA' });

export async function iniciarPagamento(utilizadorId: string, dados: Dados): Promise<Pagamento> {
  await expirarSeVencido(dados.pedidoId);
  const pedido = await bd.pedido.findFirst({ where: { id: dados.pedidoId, utilizadorId } });
  if (!pedido) throw naoEncontrado('Pedido não encontrado.');
  if (pedido.estado !== 'PENDENTE') throw conflito('Este pedido já não aceita pagamentos. Volte a seleccionar os ingressos.');

  const fornecedor = obterFornecedor();
  // Só um pagamento activo por pedido.
  await bd.pagamento.updateMany({ where: { pedidoId: pedido.id, estado: 'PENDENTE' }, data: { estado: 'CANCELADO' } });
  const criado = await bd.pagamento.create({
    data: {
      pedidoId: pedido.id, metodo: dados.metodo as MetodoPagamento, montante: pedido.total, expiraEm: pedido.expiraEm,
      telemovel: dados.metodo === 'MULTICAIXA_EXPRESS' ? dados.telemovel : null,
    },
  });
  const pedidoFornecedor = { pagamentoId: criado.id, montante: criado.montante, descricao: `Billet — pedido ${pedido.id}` };

  try {
    const resultado: { referenciaExterna: string; entidade?: string; referencia?: string } =
      dados.metodo === 'MULTICAIXA_EXPRESS'
        ? await fornecedor.iniciarExpress(pedidoFornecedor, dados.telemovel)
        : await fornecedor.gerarReferencia(pedidoFornecedor);
    const actualizado = await bd.pagamento.update({
      where: { id: criado.id },
      data: {
        referenciaExterna: resultado.referenciaExterna,
        ...(resultado.entidade !== undefined && resultado.referencia !== undefined
          ? { entidade: resultado.entidade, referencia: resultado.referencia }
          : {}),
      },
    });
    return paraPagamento(actualizado);
  } catch (e) {
    await bd.pagamento.update({ where: { id: criado.id }, data: { estado: 'FALHADO' } });
    throw e;
  }
}

/** Aplica o resultado do fornecedor (consulta ou webhook). Idempotente. */
export async function aplicarEstadoExterno(pagamentoId: string, estado: EstadoExterno) {
  if (estado === 'PENDENTE') return;
  const r = await bd.pagamento.updateMany({
    where: { id: pagamentoId, estado: 'PENDENTE' },
    data: estado === 'CONFIRMADO' ? { estado: 'CONFIRMADO', confirmadoEm: new Date() } : { estado: 'FALHADO' },
  });
  if (r.count === 0) return;
  if (estado === 'CONFIRMADO') {
    const p = await bd.pagamento.findUniqueOrThrow({ where: { id: pagamentoId } });
    await confirmarPedido(p.pedidoId);
  }
}

export async function aplicarWebhook(referenciaExterna: string, estado: EstadoExterno) {
  const p = await bd.pagamento.findUnique({ where: { referenciaExterna } });
  if (!p) {
    // Pode ser um pagamento do serviço de publicidade.
    if (await aplicarWebhookPublicidade(referenciaExterna, estado)) return;
    throw naoEncontrado('Pagamento desconhecido.');
  }
  // Um pagamento confirmado tardiamente (já expirado) também deve ser honrado: o dinheiro foi cobrado.
  if (p.estado === 'EXPIRADO' && estado === 'CONFIRMADO') {
    await bd.pagamento.update({ where: { id: p.id }, data: { estado: 'PENDENTE' } });
  }
  await aplicarEstadoExterno(p.id, estado);
}

export async function consultarPagamento(utilizadorId: string, id: string): Promise<Pagamento> {
  let p = await bd.pagamento.findFirst({ where: { id, pedido: { utilizadorId } } });
  if (!p) throw naoEncontrado('Pagamento não encontrado.');

  // Caminho quente (o cliente pergunta a cada poucos segundos): só verifica ESTE pedido, não varre a tabela toda.
  if (p.estado === 'PENDENTE' && p.expiraEm < new Date()) {
    await expirarSeVencido(p.pedidoId);
    p = await bd.pagamento.findUniqueOrThrow({ where: { id } });
  }

  if (p.estado === 'PENDENTE' && p.referenciaExterna) {
    const estado = await obterFornecedor().consultar(p.referenciaExterna, p.criadoEm);
    await aplicarEstadoExterno(p.id, estado);
    p = await bd.pagamento.findUniqueOrThrow({ where: { id } });
  }
  return paraPagamento(p);
}
