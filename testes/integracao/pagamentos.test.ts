import { beforeEach, describe, expect, it, vi } from 'vitest';
import { aplicarWebhook, consultarPagamento, iniciarPagamento } from '@/servidor/servicos/pagamentos';
import { confirmarPedido, criarPedido, libertarPedidosExpirados } from '@/servidor/servicos/pedidos';
import { bd, limparBd } from '../ajuda/bd';
import { emailsEnviados, limparEmails, ultimoEmail } from '../ajuda/emails';
import { erroDeAsync } from '../ajuda/erros';
import { criarEventoDemo, criarUtilizador, tipoDe } from '../ajuda/fabricas';

type Utilizador = Awaited<ReturnType<typeof criarUtilizador>>;
type Evento = Awaited<ReturnType<typeof criarEventoDemo>>;

let dono: Utilizador;
let comprador: Utilizador;
let evento: Evento;

const tipoActual = (e: Evento = evento) => bd.tipoIngresso.findUniqueOrThrow({ where: { id: tipoDe(e).id } });
const novoPedido = (utilizador = comprador, quantidade = 2, e: Evento = evento) =>
  criarPedido(utilizador.id, [{ eventoId: e.slug, tipoId: tipoDe(e).id, quantidade }]);
const express = (utilizador: Utilizador, pedidoId: string, telemovel = '923456789') =>
  iniciarPagamento(utilizador.id, { pedidoId, metodo: 'MULTICAIXA_EXPRESS', telemovel });
const referenciaExterna = async (pagamentoId: string) => (await bd.pagamento.findUniqueOrThrow({ where: { id: pagamentoId } })).referenciaExterna!;
const avancar = (ms: number) => {
  if (!vi.isFakeTimers()) vi.useFakeTimers({ toFake: ['Date'] }); // só o relógio: o acesso à base de dados continua normal
  vi.setSystemTime(Date.now() + ms);
};
const expirar = async (pedidoId: string) => {
  await bd.pedido.update({ where: { id: pedidoId }, data: { expiraEm: new Date(Date.now() - 1000) } });
  await libertarPedidosExpirados();
};

beforeEach(async () => {
  await limparBd();
  limparEmails();
  dono = await criarUtilizador();
  comprador = await criarUtilizador();
  evento = await criarEventoDemo({ donoId: dono.id, tipos: [{ nome: 'Normal', preco: 10000, lugares: 10 }] });
});

describe('pagamento Multicaixa Express', () => {
  it('confirma, converte reservas em vendas, emite ingressos e envia o email', async () => {
    const pedido = await novoPedido();
    const pag = await express(comprador, pedido.id);
    expect(pag).toMatchObject({ estado: 'PENDENTE', montante: 20000, metodo: 'MULTICAIXA_EXPRESS' });
    expect((await consultarPagamento(comprador.id, pag.id)).estado).toBe('PENDENTE');

    avancar(9_000);
    expect((await consultarPagamento(comprador.id, pag.id)).estado).toBe('CONFIRMADO');

    expect((await bd.pedido.findUniqueOrThrow({ where: { id: pedido.id } })).estado).toBe('PAGO');
    const tipo = await tipoActual();
    expect(tipo).toMatchObject({ vendidos: 2, reservados: 0 });

    const ingressos = await bd.ingresso.findMany({ where: { pedidoId: pedido.id } });
    expect(ingressos).toHaveLength(2);
    expect(new Set(ingressos.map((i) => i.codigo)).size).toBe(2);
    for (const i of ingressos) {
      expect(i.codigo).toMatch(/^BLT-[A-HJ-NP-Z2-9]{10}$/);
      expect(i).toMatchObject({ utilizadorId: comprador.id, origem: 'COMPRA', usadoEm: null });
    }

    const enviado = ultimoEmail();
    expect(enviado?.para).toBe(comprador.email);
    expect(enviado?.mensagem.assunto).toContain('ingressos');
    expect(enviado?.mensagem.anexos).toHaveLength(2);
  });

  it('confirmar várias vezes não duplica ingressos nem emails', async () => {
    const pedido = await novoPedido();
    await express(comprador, pedido.id);
    await Promise.all([confirmarPedido(pedido.id), confirmarPedido(pedido.id), confirmarPedido(pedido.id)]);
    await confirmarPedido(pedido.id);

    expect(await bd.ingresso.count({ where: { pedidoId: pedido.id } })).toBe(2);
    expect((await tipoActual()).vendidos).toBe(2);
    expect(emailsEnviados().filter((e) => e.mensagem.assunto.includes('ingressos'))).toHaveLength(1);
  });

  it('números recusados terminam em FALHADO e mantêm a reserva até expirar', async () => {
    const pedido = await novoPedido();
    const pag = await express(comprador, pedido.id, '923450000');
    avancar(4_000);
    expect((await consultarPagamento(comprador.id, pag.id)).estado).toBe('FALHADO');
    expect((await bd.pedido.findUniqueOrThrow({ where: { id: pedido.id } })).estado).toBe('PENDENTE');
    expect(await bd.ingresso.count()).toBe(0);
    expect((await tipoActual()).reservados).toBe(2);
  });

  it('um pedido expirado já não aceita pagamentos', async () => {
    const pedido = await novoPedido();
    await expirar(pedido.id);
    expect(await erroDeAsync(express(comprador, pedido.id))).toMatchObject({ estado: 409 });
  });

  it('um pedido vencido (sem varrimento prévio) é expirado ao tentar pagar, libertando só os seus lugares', async () => {
    const pedido = await novoPedido();
    await bd.pedido.update({ where: { id: pedido.id }, data: { expiraEm: new Date(Date.now() - 1000) } }); // sem libertarPedidosExpirados
    expect(await erroDeAsync(express(comprador, pedido.id))).toMatchObject({ estado: 409 });
    expect((await bd.pedido.findUniqueOrThrow({ where: { id: pedido.id } })).estado).toBe('EXPIRADO');
    expect((await tipoActual()).reservados).toBe(0);
  });

  it('a consulta de um pagamento vencido devolve EXPIRADO e liberta a reserva (sem varrer a tabela)', async () => {
    const pedido = await novoPedido();
    const pag = await express(comprador, pedido.id);
    await bd.pedido.update({ where: { id: pedido.id }, data: { expiraEm: new Date(Date.now() - 1000) } });
    await bd.pagamento.update({ where: { id: pag.id }, data: { expiraEm: new Date(Date.now() - 1000) } });

    expect((await consultarPagamento(comprador.id, pag.id)).estado).toBe('EXPIRADO');
    expect((await tipoActual()).reservados).toBe(0);
  });

  it('a consulta de um pagamento não toca nos pedidos vencidos de outras pessoas', async () => {
    const outro = await criarUtilizador();
    const alheio = await novoPedido(outro, 1);
    await bd.pedido.update({ where: { id: alheio.id }, data: { expiraEm: new Date(Date.now() - 1000) } });

    const meu = await novoPedido(comprador, 1); // criarPedido varre tudo: o alheio expira aqui, é esperado
    const pag = await express(comprador, meu.id);
    await bd.pedido.create({ data: { utilizadorId: outro.id, total: 1, expiraEm: new Date(Date.now() - 1000) } });
    await consultarPagamento(comprador.id, pag.id);
    // O pedido vencido criado depois da última varredura continua PENDENTE: a consulta só trata do pedido em causa.
    expect(await bd.pedido.count({ where: { estado: 'PENDENTE', utilizadorId: outro.id } })).toBe(1);
  });

  it('um novo pagamento cancela o anterior', async () => {
    const pedido = await novoPedido();
    const primeiro = await express(comprador, pedido.id);
    const segundo = await iniciarPagamento(comprador.id, { pedidoId: pedido.id, metodo: 'REFERENCIA' });
    expect((await bd.pagamento.findUniqueOrThrow({ where: { id: primeiro.id } })).estado).toBe('CANCELADO');
    expect((await bd.pagamento.findUniqueOrThrow({ where: { id: segundo.id } })).estado).toBe('PENDENTE');
  });

  it('ninguém acede aos pedidos e pagamentos de outra pessoa', async () => {
    const intruso = await criarUtilizador();
    const pedido = await novoPedido();
    expect(await erroDeAsync(express(intruso, pedido.id))).toMatchObject({ estado: 404 });
    const pag = await express(comprador, pedido.id);
    expect(await erroDeAsync(consultarPagamento(intruso.id, pag.id))).toMatchObject({ estado: 404 });
  });
});

describe('pagamento por referência', () => {
  it('gera entidade e referência e confirma ao fim de 20 s', async () => {
    const pedido = await novoPedido();
    const pag = await iniciarPagamento(comprador.id, { pedidoId: pedido.id, metodo: 'REFERENCIA' });
    expect(pag.entidade).toBe('11223');
    expect(pag.referencia).toMatch(/^\d{9}$/);
    avancar(10_000);
    expect((await consultarPagamento(comprador.id, pag.id)).estado).toBe('PENDENTE');
    avancar(15_000);
    expect((await consultarPagamento(comprador.id, pag.id)).estado).toBe('CONFIRMADO');
  });
});

describe('webhook do fornecedor', () => {
  it('confirmação conclui o pedido', async () => {
    const pedido = await novoPedido();
    const pag = await express(comprador, pedido.id);
    await aplicarWebhook(await referenciaExterna(pag.id), 'CONFIRMADO');
    expect((await bd.pedido.findUniqueOrThrow({ where: { id: pedido.id } })).estado).toBe('PAGO');
    expect(await bd.ingresso.count()).toBe(2);
  });

  it('falha marca o pagamento como FALHADO', async () => {
    const pedido = await novoPedido();
    const pag = await express(comprador, pedido.id);
    await aplicarWebhook(await referenciaExterna(pag.id), 'FALHADO');
    expect((await bd.pagamento.findUniqueOrThrow({ where: { id: pag.id } })).estado).toBe('FALHADO');
  });

  it('referências desconhecidas dão 404', async () => {
    expect(await erroDeAsync(aplicarWebhook('SIM-NAO-EXISTE', 'CONFIRMADO'))).toMatchObject({ estado: 404 });
  });

  it('confirmação tardia (reserva já expirada) é honrada quando ainda há lugares', async () => {
    const pedido = await novoPedido();
    const pag = await express(comprador, pedido.id);
    await expirar(pedido.id);
    expect((await tipoActual()).reservados).toBe(0);

    await aplicarWebhook(await referenciaExterna(pag.id), 'CONFIRMADO');
    expect((await bd.pedido.findUniqueOrThrow({ where: { id: pedido.id } })).estado).toBe('PAGO');
    expect((await bd.pagamento.findUniqueOrThrow({ where: { id: pag.id } })).estado).toBe('CONFIRMADO');
    expect((await tipoActual()).vendidos).toBe(2);
    expect(await bd.ingresso.count({ where: { pedidoId: pedido.id } })).toBe(2);
  });

  it('confirmação tardia sem lugares livres vai para reembolso e avisa o cliente', async () => {
    const raro = await criarEventoDemo({ donoId: dono.id, tipos: [{ nome: 'Normal', preco: 10000, lugares: 1 }] });
    const outro = await criarUtilizador();

    const pedidoA = await novoPedido(comprador, 1, raro);
    const pagA = await express(comprador, pedidoA.id);
    await expirar(pedidoA.id);

    // Entretanto, outra pessoa compra o único lugar.
    const pedidoB = await novoPedido(outro, 1, raro);
    const pagB = await express(outro, pedidoB.id);
    await aplicarWebhook(await referenciaExterna(pagB.id), 'CONFIRMADO');
    expect((await bd.pedido.findUniqueOrThrow({ where: { id: pedidoB.id } })).estado).toBe('PAGO');

    limparEmails();
    await aplicarWebhook(await referenciaExterna(pagA.id), 'CONFIRMADO');

    expect((await bd.pedido.findUniqueOrThrow({ where: { id: pedidoA.id } })).estado).toBe('REEMBOLSAR');
    expect(await bd.ingresso.count({ where: { pedidoId: pedidoA.id } })).toBe(0);
    expect((await tipoActual(raro)).vendidos).toBe(1); // nunca ultrapassa a lotação
    expect(ultimoEmail()).toMatchObject({ para: comprador.email });
    expect(ultimoEmail()?.mensagem.assunto).toBe('Reembolso do seu pagamento');
  });
});
