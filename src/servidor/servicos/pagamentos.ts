import 'server-only';
import type { Pagamento as PagamentoBD } from '@prisma/client';
import type { MetodoPagamento, Pagamento } from '@/tipos';
import { bd } from '../bd';
import { enviarEmail, modelos } from '../email';
import { formatarKz } from '@/utilitarios/formatar';
import { conflito, naoEncontrado } from '../erros';
import { obterFornecedor, type EstadoExterno } from '../pagamentos/fornecedor';
import { confirmarPedido, expirarSeVencido } from './pedidos';
import { prazoReferenciaMinutos } from '../pagamentos/config';
import { aplicarWebhookPublicidade } from './pagamentosPublicidade';
import { notificarDevolucao } from './notificacoes';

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
  if (pedido.total === 0) return emitirGratis(pedido.id, pedido.expiraEm);

  const fornecedor = obterFornecedor();
  // Só um pagamento activo por pedido.
  await bd.pagamento.updateMany({ where: { pedidoId: pedido.id, estado: 'PENDENTE' }, data: { estado: 'CANCELADO' } });
  // Uma referência bancária precisa de mais tempo. O prazo conta desde o pedido, para não se prolongar a cada tentativa.
  let expiraEm = pedido.expiraEm;
  if (dados.metodo === 'REFERENCIA') {
    const limite = new Date(pedido.criadoEm.getTime() + prazoReferenciaMinutos() * 60_000);
    if (limite > expiraEm) {
      expiraEm = limite;
      await bd.pedido.updateMany({ where: { id: pedido.id, estado: 'PENDENTE' }, data: { expiraEm } });
    }
  }
  const criado = await bd.pagamento.create({
    data: {
      pedidoId: pedido.id, metodo: dados.metodo as MetodoPagamento, montante: pedido.total, expiraEm,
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
    // A referência paga-se mais tarde, muitas vezes noutro sítio: tem de ficar no email.
    if (actualizado.referencia) await enviarReferencia(utilizadorId, actualizado);
    return paraPagamento(actualizado);
  } catch (e) {
    await bd.pagamento.update({ where: { id: criado.id }, data: { estado: 'FALHADO' } });
    throw e;
  }
}

async function enviarReferencia(utilizadorId: string, p: PagamentoBD) {
  const u = await bd.utilizador.findUniqueOrThrow({ where: { id: utilizadorId } });
  await enviarEmail(u.email, () => modelos.aviso({
    nome: u.nome, assunto: 'Dados para pagar os seus ingressos', titulo: 'Referência de pagamento',
    linhas: [`Entidade: ${p.entidade}.`, `Referência: ${p.referencia}.`, `Valor: ${formatarKz(p.montante)}.`,
      `Pague até ${p.expiraEm.toLocaleString('pt-AO', { timeZone: 'Africa/Luanda' })}. Depois desse prazo os lugares são libertados.`],
    accao: { rotulo: 'Ver os meus pedidos', caminho: '/conta' },
  }));
}

/** Ingressos de 0 Kz: emitidos de imediato, sem fornecedor de pagamentos. */
async function emitirGratis(pedidoId: string, expiraEm: Date): Promise<Pagamento> {
  const p = await bd.pagamento.create({ data: { pedidoId, metodo: 'REFERENCIA', estado: 'CONFIRMADO', montante: 0, expiraEm, confirmadoEm: new Date() } });
  await confirmarPedido(pedidoId);
  return paraPagamento(p);
}

/**
 * Aplica o resultado do fornecedor (consulta, webhook ou reconciliação). Idempotente.
 * Uma confirmação é aceite em qualquer estado local (cancelado, expirado, recusado): o dinheiro foi cobrado,
 * por isso termina sempre em ingressos ou num registo de reembolso.
 */
export async function aplicarEstadoExterno(pagamentoId: string, estado: EstadoExterno) {
  if (estado === 'PENDENTE') return;
  if (estado === 'FALHADO') {
    await bd.pagamento.updateMany({ where: { id: pagamentoId, estado: 'PENDENTE' }, data: { estado: 'FALHADO' } });
    return;
  }
  await bd.pagamento.updateMany({ where: { id: pagamentoId, estado: { not: 'CONFIRMADO' } }, data: { estado: 'CONFIRMADO', confirmadoEm: new Date() } });
  const p = await bd.pagamento.findUniqueOrThrow({ where: { id: pagamentoId } });
  // Também corre em repetições: recupera uma falha entre marcar o pagamento e emitir os ingressos.
  await confirmarPedido(p.pedidoId);
  await assinalarExcedentes(p.pedidoId);
}

/** Cada pedido só pode ser pago uma vez: os restantes pagamentos confirmados (ou todos, se cancelado) são a devolver. */
async function assinalarExcedentes(pedidoId: string) {
  const pedido = await bd.pedido.findUniqueOrThrow({
    where: { id: pedidoId },
    include: { utilizador: true, pagamentos: { where: { estado: 'CONFIRMADO' }, orderBy: [{ confirmadoEm: 'asc' }, { id: 'asc' }] } },
  });
  const excedentes = pedido.estado === 'CANCELADO' ? pedido.pagamentos : pedido.pagamentos.slice(1);
  for (const p of excedentes) {
    const r = await bd.pagamento.updateMany({ where: { id: p.id, reembolsoPedidoEm: null }, data: { reembolsoPedidoEm: new Date() } });
    if (r.count) await notificarDevolucao(pedido.utilizador, p.montante);
  }
}

export async function aplicarWebhook(referenciaExterna: string, estado: EstadoExterno) {
  const p = await bd.pagamento.findUnique({ where: { referenciaExterna } });
  if (!p) {
    // Pode ser um pagamento do serviço de publicidade.
    if (await aplicarWebhookPublicidade(referenciaExterna, estado)) return;
    throw naoEncontrado('Pagamento desconhecido.');
  }
  await aplicarEstadoExterno(p.id, estado);
}

export async function consultarPagamento(utilizadorId: string, id: string): Promise<Pagamento> {
  let p = await bd.pagamento.findFirst({ where: { id, pedido: { utilizadorId } } });
  if (!p) throw naoEncontrado('Pagamento não encontrado.');

  if (p.estado === 'PENDENTE') {
    const fornecedor = obterFornecedor();
    const vencido = p.expiraEm < new Date();
    // Antes de expirar, pergunta ao fornecedor: o cliente pode ter pago mesmo no limite.
    if (p.referenciaExterna && (!vencido || fornecedor.reconciliavel)) {
      await aplicarEstadoExterno(p.id, await fornecedor.consultar(p.referenciaExterna, p.criadoEm));
    }
    // Caminho quente (o cliente pergunta a cada poucos segundos): só verifica ESTE pedido, não varre a tabela toda.
    if (vencido) await expirarSeVencido(p.pedidoId);
    p = await bd.pagamento.findUniqueOrThrow({ where: { id } });
  }
  return paraPagamento(p);
}
