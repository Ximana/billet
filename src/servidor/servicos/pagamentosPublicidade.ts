import 'server-only';
import type { PagamentoPublicidade as PagamentoBD } from '@prisma/client';
import type { MetodoPagamento, Pagamento } from '@/tipos';
import { formatarKz } from '@/utilitarios/formatar';
import { bd } from '../bd';
import { conflito, naoEncontrado } from '../erros';
import { enviarEmail, modelos } from '../email';
import { obterFornecedor, type EstadoExterno } from '../pagamentos/fornecedor';
import { avisarNovasPropostas } from './campanhas';
import { notificarDevolucao } from './notificacoes';

const VALIDADE_MS = 30 * 60_000;

const paraPagamento = (p: PagamentoBD): Pagamento => ({
  id: p.id, metodo: p.metodo, estado: p.estado, montante: p.montante, expiraEm: p.expiraEm.toISOString(),
  entidade: p.entidade ?? undefined, referencia: p.referencia ?? undefined,
});

type Dados = { alvo: 'CAMPANHA' | 'PROPOSTA'; id: string } & ({ metodo: 'MULTICAIXA_EXPRESS'; telemovel: string } | { metodo: 'REFERENCIA' });

/** Inicia o pagamento do pacote de publicidade (alvo CAMPANHA) ou do cachê acordado com um influenciador (alvo PROPOSTA). */
export async function iniciarPagamentoPublicidade(utilizadorId: string, dados: Dados): Promise<Pagamento> {
  let campanhaId: string;
  let propostaId: string | null = null;
  let montante: number;
  let descricao: string;

  if (dados.alvo === 'CAMPANHA') {
    const c = await bd.campanha.findFirst({ where: { id: dados.id, donoId: utilizadorId } });
    if (!c) throw naoEncontrado('Campanha não encontrada.');
    if (c.estado !== 'AGUARDA_PAGAMENTO') throw conflito('Esta campanha já foi paga.');
    if (c.dataFim.toISOString().slice(0, 10) < new Date().toISOString().slice(0, 10)) throw conflito('O evento já terminou.');
    campanhaId = c.id; montante = c.preco; descricao = `Billet — publicidade ${c.titulo}`;
  } else {
    const p = await bd.proposta.findFirst({ where: { id: dados.id, campanha: { donoId: utilizadorId } }, include: { campanha: true } });
    if (!p) throw naoEncontrado('Proposta não encontrada.');
    if (p.estado !== 'ACEITE') throw conflito('Só pode pagar um cachê depois de o influenciador aceitar o valor.');
    if (!['EM_ANALISE', 'ACTIVA'].includes(p.campanha.estado)) throw conflito('Pague primeiro o pacote da campanha.');
    campanhaId = p.campanhaId; propostaId = p.id; montante = p.cache; descricao = `Billet — cachê ${p.campanha.titulo}`;
  }

  const fornecedor = obterFornecedor();
  // Só um pagamento activo por alvo.
  await bd.pagamentoPublicidade.updateMany({
    where: { estado: 'PENDENTE', ...(propostaId ? { propostaId } : { campanhaId, tipo: 'SERVICO' }) },
    data: { estado: 'CANCELADO' },
  });
  const criado = await bd.pagamentoPublicidade.create({
    data: {
      tipo: propostaId ? 'CACHE' : 'SERVICO', campanhaId, propostaId, metodo: dados.metodo as MetodoPagamento, montante,
      expiraEm: new Date(Date.now() + VALIDADE_MS), telemovel: dados.metodo === 'MULTICAIXA_EXPRESS' ? dados.telemovel : null,
    },
  });
  const pedido = { pagamentoId: criado.id, montante, descricao };
  try {
    const r: { referenciaExterna: string; entidade?: string; referencia?: string } =
      dados.metodo === 'MULTICAIXA_EXPRESS' ? await fornecedor.iniciarExpress(pedido, dados.telemovel) : await fornecedor.gerarReferencia(pedido);
    const actualizado = await bd.pagamentoPublicidade.update({
      where: { id: criado.id },
      data: { referenciaExterna: r.referenciaExterna, ...(r.entidade !== undefined && r.referencia !== undefined ? { entidade: r.entidade, referencia: r.referencia } : {}) },
    });
    return paraPagamento(actualizado);
  } catch (e) {
    await bd.pagamentoPublicidade.update({ where: { id: criado.id }, data: { estado: 'FALHADO' } });
    throw e;
  }
}

/**
 * Aplica o resultado do fornecedor. Idempotente: só o primeiro «confirmado» tem efeitos.
 * Se o dinheiro já não tiver destino (campanha recusada, proposta cancelada, pago em duplicado), fica a reembolsar.
 */
export async function aplicarEstadoExternoPublicidade(pagamentoId: string, estado: EstadoExterno) {
  if (estado === 'PENDENTE') return;
  if (estado === 'FALHADO') {
    await bd.pagamentoPublicidade.updateMany({ where: { id: pagamentoId, estado: 'PENDENTE' }, data: { estado: 'FALHADO' } });
    return;
  }
  const r = await bd.pagamentoPublicidade.updateMany({ where: { id: pagamentoId, estado: { not: 'CONFIRMADO' } }, data: { estado: 'CONFIRMADO', confirmadoEm: new Date() } });
  if (r.count === 0) return;

  const p = await bd.pagamentoPublicidade.findUniqueOrThrow({ where: { id: pagamentoId }, include: { campanha: { include: { dono: true } } } });
  if (p.tipo === 'SERVICO') {
    const mudou = await bd.campanha.updateMany({ where: { id: p.campanhaId, estado: 'AGUARDA_PAGAMENTO' }, data: { estado: 'EM_ANALISE' } });
    if (mudou.count === 0) return devolver(p.id, p.campanha.dono, p.montante);
    await enviarEmail(p.campanha.dono.email, () => modelos.aviso({
      nome: p.campanha.dono.nome, assunto: `Pagamento recebido: ${p.campanha.titulo}`, titulo: 'Pagamento recebido',
      linhas: [`Recebemos ${formatarKz(p.montante)} pela publicidade de «${p.campanha.titulo}».`, 'A nossa equipa vai rever o anúncio e avisamos assim que estiver no ar.'],
      accao: { rotulo: 'Ver a campanha', caminho: `/publicitar/campanhas/${p.campanhaId}` },
    }));
    await avisarNovasPropostas(p.campanhaId);
  } else if (p.propostaId) {
    const mudou = await bd.proposta.updateMany({ where: { id: p.propostaId, estado: 'ACEITE', campanha: { estado: { in: ['EM_ANALISE', 'ACTIVA'] } } }, data: { estado: 'PAGA' } });
    if (mudou.count === 0) return devolver(p.id, p.campanha.dono, p.montante);
    const prop = await bd.proposta.findUniqueOrThrow({ where: { id: p.propostaId }, include: { influenciador: { include: { utilizador: true } } } });
    const alvos = [
      { nome: p.campanha.dono.nome, email: p.campanha.dono.email, linha: `O cachê de ${formatarKz(p.montante)} para ${prop.influenciador.nomeArtistico} foi pago. A divulgação pode avançar.` },
      { nome: prop.influenciador.utilizador.nome, email: prop.influenciador.utilizador.email, linha: `O cachê de ${formatarKz(p.montante)} da campanha «${p.campanha.titulo}» foi pago à Billet. Pode avançar com a divulgação; o repasse (menos ${prop.comissaoPercentagem}% de comissão) é feito pela Billet.` },
    ];
    for (const a of alvos) {
      await enviarEmail(a.email, () => modelos.aviso({ nome: a.nome, assunto: `Cachê pago: ${p.campanha.titulo}`, titulo: 'Cachê pago', linhas: [a.linha] }));
    }
  }
}

async function devolver(pagamentoId: string, dono: { nome: string; email: string }, montante: number) {
  await bd.pagamentoPublicidade.update({ where: { id: pagamentoId }, data: { reembolsoPedidoEm: new Date() } });
  await notificarDevolucao(dono, montante);
}

/** Devolve `false` se a referência não for de publicidade (para o webhook tentar os pagamentos de ingressos). */
export async function aplicarWebhookPublicidade(referenciaExterna: string, estado: EstadoExterno): Promise<boolean> {
  const p = await bd.pagamentoPublicidade.findUnique({ where: { referenciaExterna } });
  if (!p) return false;
  await aplicarEstadoExternoPublicidade(p.id, estado);
  return true;
}

export async function consultarPagamentoPublicidade(utilizadorId: string, id: string): Promise<Pagamento> {
  let p = await bd.pagamentoPublicidade.findFirst({ where: { id, campanha: { donoId: utilizadorId } } });
  if (!p) throw naoEncontrado('Pagamento não encontrado.');
  if (p.estado === 'PENDENTE' && p.expiraEm < new Date()) {
    // Antes de expirar, pergunta ao fornecedor: o cliente pode ter pago mesmo no limite.
    if (p.referenciaExterna) await aplicarEstadoExternoPublicidade(p.id, await obterFornecedor().consultar(p.referenciaExterna, p.criadoEm));
    await bd.pagamentoPublicidade.updateMany({ where: { id, estado: 'PENDENTE' }, data: { estado: 'EXPIRADO' } });
    return paraPagamento(await bd.pagamentoPublicidade.findUniqueOrThrow({ where: { id } }));
  }
  if (p.estado === 'PENDENTE' && p.referenciaExterna) {
    await aplicarEstadoExternoPublicidade(p.id, await obterFornecedor().consultar(p.referenciaExterna, p.criadoEm));
    p = await bd.pagamentoPublicidade.findUniqueOrThrow({ where: { id } });
  }
  return paraPagamento(p);
}
