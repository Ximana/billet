import { beforeEach, describe, expect, it } from 'vitest';
import { criarPedido, libertarPedidosExpirados } from '@/servidor/servicos/pedidos';
import { bd, limparBd } from '../ajuda/bd';
import { erroDeAsync } from '../ajuda/erros';
import { criarEventoDemo, criarUtilizador, tipoDe } from '../ajuda/fabricas';

let comprador: Awaited<ReturnType<typeof criarUtilizador>>;
let dono: Awaited<ReturnType<typeof criarUtilizador>>;

const reservados = async (id: string) => (await bd.tipoIngresso.findUniqueOrThrow({ where: { id } })).reservados;

beforeEach(async () => {
  await limparBd();
  dono = await criarUtilizador();
  comprador = await criarUtilizador();
});

describe('criarPedido', () => {
  it('calcula o total no servidor e reserva os lugares', async () => {
    const e = await criarEventoDemo({ donoId: dono.id, tipos: [{ nome: 'Normal', preco: 10000, lugares: 5 }, { nome: 'VIP', preco: 50000, lugares: 2 }] });
    const pedido = await criarPedido(comprador.id, [
      { eventoId: e.slug, tipoId: tipoDe(e).id, quantidade: 2 },
      { eventoId: e.slug, tipoId: tipoDe(e, 'VIP').id, quantidade: 1 },
    ]);
    expect(pedido.total).toBe(2 * 10000 + 50000);
    expect(await reservados(tipoDe(e).id)).toBe(2);
    expect(await reservados(tipoDe(e, 'VIP').id)).toBe(1);
    const p = await bd.pedido.findUniqueOrThrow({ where: { id: pedido.id }, include: { itens: true } });
    expect(p.estado).toBe('PENDENTE');
    expect(p.itens.map((i) => i.precoUnitario).sort()).toEqual([10000, 50000]);
    expect(new Date(p.expiraEm).getTime()).toBeGreaterThan(Date.now() + 9 * 60_000);
  });

  it('junta linhas repetidas do mesmo tipo', async () => {
    const e = await criarEventoDemo({ donoId: dono.id });
    const t = tipoDe(e).id;
    const pedido = await criarPedido(comprador.id, [
      { eventoId: e.slug, tipoId: t, quantidade: 1 },
      { eventoId: e.slug, tipoId: t, quantidade: 2 },
    ]);
    const itens = await bd.itemPedido.findMany({ where: { pedidoId: pedido.id } });
    expect(itens).toHaveLength(1);
    expect(itens[0].quantidade).toBe(3);
  });

  it('nunca vende mais lugares do que existem, mesmo com pedidos em simultâneo', async () => {
    const e = await criarEventoDemo({ donoId: dono.id, tipos: [{ nome: 'Normal', preco: 1000, lugares: 3 }] });
    const t = tipoDe(e).id;
    const compradores = await Promise.all(Array.from({ length: 6 }, () => criarUtilizador()));
    const resultados = await Promise.allSettled(
      compradores.map((c) => criarPedido(c.id, [{ eventoId: e.slug, tipoId: t, quantidade: 1 }])),
    );
    expect(resultados.filter((r) => r.status === 'fulfilled')).toHaveLength(3);
    const falhas = resultados.filter((r): r is PromiseRejectedResult => r.status === 'rejected');
    expect(falhas).toHaveLength(3);
    expect(falhas.every((f) => f.reason.estado === 409)).toBe(true);
    expect(await reservados(t)).toBe(3);
  });

  it('é tudo ou nada: se um tipo esgota, nenhuma reserva fica feita', async () => {
    const e = await criarEventoDemo({ donoId: dono.id, tipos: [{ nome: 'Normal', preco: 1000, lugares: 5 }, { nome: 'VIP', preco: 5000, lugares: 1 }] });
    const erro = await erroDeAsync(criarPedido(comprador.id, [
      { eventoId: e.slug, tipoId: tipoDe(e).id, quantidade: 2 },
      { eventoId: e.slug, tipoId: tipoDe(e, 'VIP').id, quantidade: 2 },
    ]));
    expect(erro).toMatchObject({ estado: 409 });
    expect(await reservados(tipoDe(e).id)).toBe(0);
    expect(await bd.pedido.count()).toBe(0);
  });

  it('recusa eventos por publicar, vendas encerradas e tipos de outro evento', async () => {
    const pendente = await criarEventoDemo({ donoId: dono.id, estado: 'PENDENTE' });
    const encerrado = await criarEventoDemo({ donoId: dono.id, vendasEncerradas: true });
    const normal = await criarEventoDemo({ donoId: dono.id });
    const pedir = (slug: string, tipoId: string) => criarPedido(comprador.id, [{ eventoId: slug, tipoId, quantidade: 1 }]);

    expect(await erroDeAsync(pedir(pendente.slug, tipoDe(pendente).id))).toMatchObject({ estado: 409 });
    expect(await erroDeAsync(pedir(encerrado.slug, tipoDe(encerrado).id))).toMatchObject({ estado: 409 });
    expect(await erroDeAsync(pedir(normal.slug, tipoDe(pendente).id))).toMatchObject({ estado: 404 });
  });

  it('limita a 10 ingressos por tipo', async () => {
    const e = await criarEventoDemo({ donoId: dono.id, tipos: [{ nome: 'Normal', preco: 1, lugares: 100 }] });
    expect(await erroDeAsync(criarPedido(comprador.id, [{ eventoId: e.slug, tipoId: tipoDe(e).id, quantidade: 11 }]))).toMatchObject({ estado: 422 });
  });
});

describe('limite de compra personalizado', () => {
  it('respeita o limite definido para o tipo de ingresso', async () => {
    const e = await criarEventoDemo({ donoId: dono.id, tipos: [{ nome: 'Camarote', preco: 1, lugares: 100 }] });
    const t = tipoDe(e, 'Camarote');
    await bd.tipoIngresso.update({ where: { id: t.id }, data: { limiteCompra: 4 } });
    expect(await erroDeAsync(criarPedido(comprador.id, [{ eventoId: e.slug, tipoId: t.id, quantidade: 5 }]))).toMatchObject({ estado: 422 });
    await expect(criarPedido(comprador.id, [{ eventoId: e.slug, tipoId: t.id, quantidade: 4 }])).resolves.toBeTruthy();
  });
});

describe('reservas expiradas', () => {
  it('devolvem os lugares ao stock e expiram os pagamentos pendentes', async () => {
    const e = await criarEventoDemo({ donoId: dono.id });
    const t = tipoDe(e).id;
    const pedido = await criarPedido(comprador.id, [{ eventoId: e.slug, tipoId: t, quantidade: 4 }]);
    await bd.pagamento.create({ data: { pedidoId: pedido.id, metodo: 'REFERENCIA', montante: pedido.total, expiraEm: new Date() } });
    await bd.pedido.update({ where: { id: pedido.id }, data: { expiraEm: new Date(Date.now() - 1000) } });

    await libertarPedidosExpirados();
    await libertarPedidosExpirados(); // idempotente: não liberta duas vezes

    expect((await bd.pedido.findUniqueOrThrow({ where: { id: pedido.id } })).estado).toBe('EXPIRADO');
    expect(await reservados(t)).toBe(0);
    expect((await bd.pagamento.findFirstOrThrow()).estado).toBe('EXPIRADO');
  });

  it('não mexem em pedidos ainda válidos', async () => {
    const e = await criarEventoDemo({ donoId: dono.id });
    const pedido = await criarPedido(comprador.id, [{ eventoId: e.slug, tipoId: tipoDe(e).id, quantidade: 2 }]);
    await libertarPedidosExpirados();
    expect((await bd.pedido.findUniqueOrThrow({ where: { id: pedido.id } })).estado).toBe('PENDENTE');
    expect(await reservados(tipoDe(e).id)).toBe(2);
  });
});
