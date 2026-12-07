import { createHmac } from 'node:crypto';
import { beforeEach, describe, expect, it } from 'vitest';
import { POST } from '@/app/api/pagamentos/webhook/route';
import { iniciarPagamento } from '@/servidor/servicos/pagamentos';
import { criarPedido } from '@/servidor/servicos/pedidos';
import { bd, limparBd } from '../ajuda/bd';
import { criarEventoDemo, criarUtilizador, tipoDe } from '../ajuda/fabricas';

const SEGREDO = 'segredo-webhook-testes';
const contexto = { params: Promise.resolve({}) };
const assinar = (corpo: string) => createHmac('sha256', SEGREDO).update(corpo).digest('hex');
const chamar = (corpo: string, assinatura?: string) =>
  POST(new Request('http://localhost/api/pagamentos/webhook', {
    method: 'POST', body: corpo, headers: assinatura ? { 'x-assinatura': assinatura } : {},
  }), contexto);

let pedidoId: string;
let referencia: string;

beforeEach(async () => {
  await limparBd();
  const dono = await criarUtilizador();
  const cliente = await criarUtilizador();
  const evento = await criarEventoDemo({ donoId: dono.id });
  const pedido = await criarPedido(cliente.id, [{ eventoId: evento.slug, tipoId: tipoDe(evento).id, quantidade: 1 }]);
  const pagamento = await iniciarPagamento(cliente.id, { pedidoId: pedido.id, metodo: 'MULTICAIXA_EXPRESS', telemovel: '923456789' });
  pedidoId = pedido.id;
  referencia = (await bd.pagamento.findUniqueOrThrow({ where: { id: pagamento.id } })).referenciaExterna!;
});

const estadoPedido = async () => (await bd.pedido.findUniqueOrThrow({ where: { id: pedidoId } })).estado;

describe('POST /api/pagamentos/webhook', () => {
  it('rejeita pedidos sem assinatura ou com assinatura errada, sem alterar nada', async () => {
    const corpo = JSON.stringify({ referenciaExterna: referencia, estado: 'CONFIRMADO' });
    expect((await chamar(corpo)).status).toBe(401);
    expect((await chamar(corpo, 'a'.repeat(64))).status).toBe(401);
    expect((await chamar(corpo, assinar(corpo + ' '))).status).toBe(401);
    expect(await estadoPedido()).toBe('PENDENTE');
  });

  it('com assinatura válida confirma o pagamento e conclui o pedido', async () => {
    const corpo = JSON.stringify({ referenciaExterna: referencia, estado: 'CONFIRMADO' });
    const res = await chamar(corpo, assinar(corpo));
    expect(res.status).toBe(200);
    expect(await estadoPedido()).toBe('PAGO');
    expect(await bd.ingresso.count()).toBe(1);
    // O fornecedor pode reenviar a notificação: continua a responder 200 e não duplica.
    expect((await chamar(corpo, assinar(corpo))).status).toBe(200);
    expect(await bd.ingresso.count()).toBe(1);
  });

  it('valida o conteúdo mesmo com assinatura correcta', async () => {
    const mau = JSON.stringify({ referenciaExterna: referencia, estado: 'REEMBOLSADO' });
    expect((await chamar(mau, assinar(mau))).status).toBe(422);
    const lixo = 'não é json';
    expect((await chamar(lixo, assinar(lixo))).status).toBe(400);
    const desconhecido = JSON.stringify({ referenciaExterna: 'SIM-NAO-EXISTE', estado: 'CONFIRMADO' });
    expect((await chamar(desconhecido, assinar(desconhecido))).status).toBe(404);
  });
});
