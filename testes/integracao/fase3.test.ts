import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { listarDevolucoes, marcarDevolvido } from '@/servidor/servicos/administracao';
import { anularIngresso, cancelarEvento, pedirReembolso } from '@/servidor/servicos/anulacoes';
import { alterarPalavraPasse, eliminarConta, exportarDados } from '@/servidor/servicos/conta';
import { decidirAlteracao, editarEvento, obterEventoParaEditar } from '@/servidor/servicos/edicao';
import { apagarCategoria, guardarCategoria, listarCategoriasAdmin } from '@/servidor/servicos/gestaoCategorias';
import { listarMeusIngressos, transferirIngresso, validarIngresso } from '@/servidor/servicos/ingressos';
import { aplicarWebhook, iniciarPagamento } from '@/servidor/servicos/pagamentos';
import { criarPedido } from '@/servidor/servicos/pedidos';
import { listarContasEventos } from '@/servidor/servicos/repasses';
import { esquemaEdicao } from '@/servidor/validacao/esquemas';
import { bd, limparBd } from '../ajuda/bd';
import { limparEmails } from '../ajuda/emails';
import { criarEventoDemo, criarUtilizador, tipoDe } from '../ajuda/fabricas';

type Utilizador = Awaited<ReturnType<typeof criarUtilizador>>;
let dono: Utilizador;
let comprador: Utilizador;
let admin: Utilizador;

beforeEach(async () => {
  await limparBd();
  limparEmails();
  dono = await criarUtilizador();
  comprador = await criarUtilizador();
  admin = await criarUtilizador({ papel: 'ADMIN' });
});
afterEach(() => vi.useRealTimers());

async function cenario(quantidade = 2, pagar = true) {
  const evento = await criarEventoDemo({ donoId: dono.id, tipos: [{ nome: 'Normal', preco: 1000, lugares: 10 }] });
  const tipo = tipoDe(evento);
  const pedido = await criarPedido(comprador.id, [{ eventoId: evento.slug, tipoId: tipo.id, quantidade }]);
  const pag = await iniciarPagamento(comprador.id, { pedidoId: pedido.id, metodo: 'REFERENCIA' });
  const referencia = (await bd.pagamento.findUniqueOrThrow({ where: { id: pag.id } })).referenciaExterna!;
  if (pagar) await aplicarWebhook(referencia, 'CONFIRMADO');
  const ingressos = await bd.ingresso.findMany({ where: { eventoId: evento.id } });
  return { evento, tipo, referencia, ingressos };
}
const vendidos = async (id: string) => (await bd.tipoIngresso.findUniqueOrThrow({ where: { id } })).vendidos;

describe('cancelar evento', () => {
  it('anula ingressos, devolve lugares e cria o reembolso uma vez', async () => {
    const { evento, tipo } = await cenario();
    await expect(cancelarEvento(evento.slug, comprador, 'Chuva')).rejects.toThrow();
    await cancelarEvento(evento.slug, dono, 'Chuva');
    expect((await bd.evento.findUniqueOrThrow({ where: { id: evento.id } })).estado).toBe('CANCELADO');
    expect(await bd.ingresso.count({ where: { anuladoEm: null } })).toBe(0);
    expect(await vendidos(tipo.id)).toBe(0);
    const [d, ...resto] = await listarDevolucoes();
    expect(resto).toHaveLength(0);
    expect(d).toMatchObject({ montante: 2000, origem: 'ANULACAO', reembolsado: false });
    expect(await listarContasEventos()).toHaveLength(0);
    await marcarDevolvido('ANULACAO', d.id);
    await expect(marcarDevolvido('ANULACAO', d.id)).rejects.toThrow();
  });

  it('um pagamento confirmado depois do cancelamento fica a reembolsar, sem ingressos', async () => {
    const { evento, referencia } = await cenario(2, false);
    await cancelarEvento(evento.slug, dono, 'Chuva');
    await aplicarWebhook(referencia, 'CONFIRMADO');
    expect(await bd.ingresso.count()).toBe(0);
    expect((await listarDevolucoes()).map((d) => d.montante)).toEqual([2000]);
  });
});

describe('editar evento', () => {
  const dados = async (slug: string, muda: (d: Awaited<ReturnType<typeof obterEventoParaEditar>>) => void) => {
    const v = await obterEventoParaEditar(slug, dono);
    muda(v);
    return esquemaEdicao.parse({
      ...v, ingressos: v.ingressos.map((i) => ({ ...i, limiteCompra: i.limite })),
      descricao: 'Uma descrição nova e suficiente.', contacto: '923456789', email: 'org@teste.ao', iban: 'AO06000600009131542530128', videos: [],
    });
  };

  it('preço e data esperam aprovação; depois de aprovados avisam e dão direito a reembolso', async () => {
    const { evento, ingressos } = await cenario();
    const d = await dados(evento.slug, (v) => { v.sessoes[0].data = '2030-06-01'; v.ingressos[0].preco = '2000'; });
    await new Promise((r) => setTimeout(r, 20));
    expect(await editarEvento(evento.slug, dono, d, null, [])).toEqual({ pendente: true });
    let e = await bd.evento.findUniqueOrThrow({ where: { id: evento.id }, include: { tiposIngresso: true } });
    expect(e.descricao).toBe('Descrição de teste do evento.'); // a descrição também espera aprovação
    expect(e.tiposIngresso[0].preco).toBe(1000);
    await expect(pedirReembolso(comprador.id, ingressos[0].codigo)).rejects.toThrow('direito');

    await decidirAlteracao(evento.slug, true);
    e = await bd.evento.findUniqueOrThrow({ where: { id: evento.id }, include: { tiposIngresso: true } });
    expect(e.descricao).toBe('Uma descrição nova e suficiente.');
    expect(e.tiposIngresso[0].preco).toBe(2000);
    expect(e.dataInicio.toISOString().slice(0, 10)).toBe('2030-06-01');
    expect((await listarMeusIngressos(comprador.id))[0].podeReembolso).toBe(true);
    await pedirReembolso(comprador.id, ingressos[0].codigo);
    await expect(pedirReembolso(comprador.id, ingressos[0].codigo)).rejects.toThrow('anulado');
    // Devolve o preço pago, não o novo.
    expect((await listarDevolucoes()).map((x) => x.montante)).toEqual([1000]);
    expect((await listarContasEventos())[0].porPagar.bruto).toBe(1000);
  });

  it('a lotação não pode ficar abaixo do vendido', async () => {
    const { evento } = await cenario();
    const d = await dados(evento.slug, (v) => { v.ingressos[0].lugares = '1'; });
    await expect(editarEvento(evento.slug, dono, d, null, [])).rejects.toThrow('lugares ocupados');
  });
});

describe('ingressos', () => {
  it('uma entrada por dia; fora do dia só forçando', async () => {
    const { evento, ingressos } = await cenario(1);
    await bd.sessaoEvento.create({
      data: { eventoId: evento.id, data: new Date('2030-05-11T00:00:00Z'), horaInicio: '09:00', horaFim: '17:00', local: 'Luanda', formato: 'PRESENCIAL', categoriaId: evento.categoriaId, ordem: 1 },
    });
    const c = ingressos[0].codigo;
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2030-05-09T10:00:00Z') });
    await expect(validarIngresso(dono, c)).rejects.toThrow('Hoje não é dia');
    await validarIngresso(dono, c, undefined, true);
    vi.setSystemTime(new Date('2030-05-10T10:00:00Z'));
    await validarIngresso(dono, c);
    await expect(validarIngresso(dono, c)).rejects.toThrow('já utilizado');
    vi.setSystemTime(new Date('2030-05-11T10:00:00Z'));
    await validarIngresso(dono, c);
  });

  it('a transferência muda o código e o anulado não entra', async () => {
    const { ingressos } = await cenario(1);
    const antigo = ingressos[0].codigo;
    const outra = await criarUtilizador();
    await transferirIngresso(comprador.id, antigo, outra.email);
    const [novo] = await bd.ingresso.findMany();
    expect(novo.codigo).not.toBe(antigo);
    expect(novo.utilizadorId).toBe(outra.id);
    await expect(validarIngresso(dono, antigo)).rejects.toThrow();
    await anularIngresso(novo.codigo, 'Fraude', false);
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2030-05-10T10:00:00Z') });
    await expect(validarIngresso(dono, novo.codigo)).rejects.toThrow('anulado');
    expect(await listarDevolucoes()).toHaveLength(0);
  });
});

describe('conta e categorias', () => {
  it('não elimina com ingressos por usar; sem pendências anonimiza', async () => {
    await cenario(1);
    await bd.utilizador.update({ where: { id: comprador.id }, data: { palavraPasseHash: (await import('bcryptjs')).hashSync('Segredo#123', 4) } });
    await expect(alterarPalavraPasse(comprador.id, 'errada', 'NovaSenha#1')).rejects.toThrow('incorrecta');
    expect((await exportarDados(comprador.id)).pedidos).toHaveLength(1);
    await expect(eliminarConta(comprador.id, 'Segredo#123')).rejects.toThrow('ingressos');
    await bd.ingresso.updateMany({ data: { usadoEm: new Date() } });
    await eliminarConta(comprador.id, 'Segredo#123');
    const u = await bd.utilizador.findUniqueOrThrow({ where: { id: comprador.id } });
    expect(u).toMatchObject({ nome: 'Conta eliminada', contacto: null });
    expect(u.email).toContain('@billet.invalid');
  });

  it('não apaga uma categoria em uso', async () => {
    await criarEventoDemo({ donoId: admin.id });
    await guardarCategoria({ nome: 'Teatro Novo', gradiente: 'linear-gradient(160deg,#111,#222)' });
    const l = await listarCategoriasAdmin();
    await apagarCategoria(l.find((c) => c.slug === 'teatro-novo')!.id);
    await expect(apagarCategoria(l.find((c) => c.usada)!.id)).rejects.toThrow('não pode ser apagada');
  });
});
