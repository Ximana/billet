import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fornecedorSimulado } from '@/servidor/pagamentos/simulado';
import { listarDevolucoes, marcarDevolvido } from '@/servidor/servicos/administracao';
import { aplicarWebhook, consultarPagamento, iniciarPagamento } from '@/servidor/servicos/pagamentos';
import { criarPedido } from '@/servidor/servicos/pedidos';
import { reconciliarPagamentos } from '@/servidor/servicos/reconciliacao';
import { listarContasEventos, registarRepasse, verificarIdentidade } from '@/servidor/servicos/repasses';
import { bd, limparBd } from '../ajuda/bd';
import { limparEmails } from '../ajuda/emails';
import { criarEventoDemo, criarUtilizador, tipoDe } from '../ajuda/fabricas';

type Utilizador = Awaited<ReturnType<typeof criarUtilizador>>;
let dono: Utilizador;
let comprador: Utilizador;

beforeEach(async () => {
  vi.useRealTimers();
  fornecedorSimulado.reconciliavel = false;
  await limparBd();
  limparEmails();
  dono = await criarUtilizador();
  comprador = await criarUtilizador();
});

const cenario = async (preco = 10_000, lugares = 10) => {
  const evento = await criarEventoDemo({ donoId: dono.id, tipos: [{ nome: 'Normal', preco, lugares }] });
  const pedir = (q = 2, u = comprador) => criarPedido(u.id, [{ eventoId: evento.slug, tipoId: tipoDe(evento).id, quantidade: q }]);
  return { evento, pedir };
};
const referencia = (pedidoId: string) => iniciarPagamento(comprador.id, { pedidoId, metodo: 'REFERENCIA' });
const externa = async (id: string) => (await bd.pagamento.findUniqueOrThrow({ where: { id } })).referenciaExterna!;
const ingressos = () => bd.ingresso.count();

describe('nenhum pagamento se perde', () => {
  it('pagar uma referência já substituída emite os ingressos; pagar também a outra gera reembolso', async () => {
    const { pedir } = await cenario();
    const pedido = await pedir();
    const antiga = await referencia(pedido.id);
    const nova = await referencia(pedido.id);

    await aplicarWebhook(await externa(antiga.id), 'CONFIRMADO');
    expect(await ingressos()).toBe(2);
    expect(await listarDevolucoes()).toHaveLength(0);

    await aplicarWebhook(await externa(nova.id), 'CONFIRMADO');
    await aplicarWebhook(await externa(nova.id), 'CONFIRMADO');
    expect(await ingressos()).toBe(2);
    const [d, ...resto] = await listarDevolucoes();
    expect(resto).toHaveLength(0);
    expect(d).toMatchObject({ id: nova.id, montante: 20_000, reembolsado: false });

    await marcarDevolvido('INGRESSOS', nova.id);
    await expect(marcarDevolvido('INGRESSOS', nova.id)).rejects.toThrow();
  });

  it('um webhook repetido recupera uma confirmação que ficou a meio', async () => {
    const { pedir } = await cenario();
    const pag = await referencia((await pedir()).id);
    await bd.pagamento.update({ where: { id: pag.id }, data: { estado: 'CONFIRMADO', confirmadoEm: new Date() } });
    await aplicarWebhook(await externa(pag.id), 'CONFIRMADO');
    expect(await ingressos()).toBe(2);
  });

  it('consulta o fornecedor antes de expirar', async () => {
    fornecedorSimulado.reconciliavel = true;
    const { pedir } = await cenario();
    const pedido = await pedir();
    const pag = await referencia(pedido.id);
    await bd.pagamento.update({ where: { id: pag.id }, data: { criadoEm: new Date(Date.now() - 60_000), expiraEm: new Date(Date.now() - 1000) } });
    await bd.pedido.update({ where: { id: pedido.id }, data: { expiraEm: new Date(Date.now() - 1000) } });
    expect((await consultarPagamento(comprador.id, pag.id)).estado).toBe('CONFIRMADO');
    expect(await ingressos()).toBe(2);
  });

  it('a reconciliação recupera um webhook perdido, e não corre com o simulado', async () => {
    const { pedir } = await cenario();
    const pag = await referencia((await pedir()).id);
    await bd.pagamento.update({ where: { id: pag.id }, data: { estado: 'EXPIRADO', criadoEm: new Date(Date.now() - 60_000) } });
    expect(await reconciliarPagamentos()).toBe(0);
    fornecedorSimulado.reconciliavel = true;
    expect(await reconciliarPagamentos()).toBe(1);
    expect(await ingressos()).toBe(2);
  });
});

describe('prazos e ingressos gratuitos', () => {
  it('a referência tem mais tempo, sem se prolongar a cada tentativa', async () => {
    const { pedir } = await cenario();
    const pedido = await pedir();
    const a = await referencia(pedido.id);
    const b = await referencia(pedido.id);
    expect(a.expiraEm).toBe(b.expiraEm);
    const criado = (await bd.pedido.findUniqueOrThrow({ where: { id: pedido.id } })).criadoEm.getTime();
    expect(new Date(a.expiraEm).getTime() - criado).toBe(60 * 60_000);
  });

  it('um ingresso de 0 Kz é emitido de imediato e tem limite por conta', async () => {
    const { pedir } = await cenario(0, 100);
    const pedido = await pedir(8);
    const pag = await referencia(pedido.id);
    expect(pag).toMatchObject({ estado: 'CONFIRMADO', montante: 0 });
    expect(pag.referencia).toBeUndefined();
    expect(await ingressos()).toBe(8);
    await expect(pedir(3)).rejects.toThrow('por conta');
  });
});

describe('repasses aos organizadores', () => {
  const vender = async () => {
    const { evento, pedir } = await cenario();
    const pag = await referencia((await pedir(3)).id);
    await aplicarWebhook(await externa(pag.id), 'CONFIRMADO');
    return evento;
  };
  const terminar = async (eventoId: string) => {
    const d = new Date('2020-01-01T00:00:00Z');
    await bd.evento.update({ where: { id: eventoId }, data: { dataInicio: d } });
    await bd.sessaoEvento.updateMany({ where: { eventoId }, data: { data: d } });
  };

  it('só depois do evento, com identidade verificada, uma única vez', async () => {
    const evento = await vender();
    const [conta] = await listarContasEventos();
    expect(conta.porPagar).toEqual({ bruto: 30_000, comissao: 3_000, liquido: 27_000 });

    await expect(registarRepasse(evento.id, 'TRF-1', 27_000)).rejects.toThrow('depois de o evento terminar');
    await terminar(evento.id);
    await expect(registarRepasse(evento.id, 'TRF-1', 27_000)).rejects.toThrow('identidade');
    await verificarIdentidade(dono.id);
    await expect(registarRepasse(evento.id, 'TRF-1', 1)).rejects.toThrow('mudaram');

    const r = await Promise.allSettled([registarRepasse(evento.id, 'TRF-1', 27_000), registarRepasse(evento.id, 'TRF-2', 27_000)]);
    expect(r.filter((x) => x.status === 'fulfilled')).toHaveLength(1);
    expect(await bd.repasse.count()).toBe(1);
    const [depois] = await listarContasEventos();
    expect(depois.porPagar.liquido).toBe(0);
    expect(depois.pagos[0]).toMatchObject({ liquido: 27_000 });
  });

  it('com um fornecedor real, as vendas de demonstração não são transferidas', async () => {
    await vender();
    vi.stubEnv('PAGAMENTOS_FORNECEDOR', 'real');
    expect(await listarContasEventos()).toHaveLength(0);
    vi.unstubAllEnvs();
  });
});
