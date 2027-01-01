import { beforeEach, describe, expect, it } from 'vitest';
import { decidirEvento, suspenderConta } from '@/servidor/servicos/administracao';
import { anularIngresso } from '@/servidor/servicos/anulacoes';
import { decidirAlteracao, editarEvento, alterarIban, obterEventoParaEditar } from '@/servidor/servicos/edicao';
import { oferecerIngressos } from '@/servidor/servicos/eventos';
import { ingressosDoPedido, transferirIngresso } from '@/servidor/servicos/ingressos';
import { iniciarPagamento } from '@/servidor/servicos/pagamentos';
import { criarPedido } from '@/servidor/servicos/pedidos';
import { listarContasEventos, registarRepasse, verificarIdentidade } from '@/servidor/servicos/repasses';
import { autenticarUtilizador } from '@/servidor/servicos/utilizadores';
import { esquemaEdicao, esquemaRedefinicao } from '@/servidor/validacao/esquemas';
import { ibanComControloCerto } from '@/servidor/validacao/iban';
import { bd, limparBd } from '../ajuda/bd';
import { limparEmails } from '../ajuda/emails';
import { erroDeAsync } from '../ajuda/erros';
import { PALAVRA_PASSE_TESTE, criarEventoDemo, criarUtilizador, tipoDe } from '../ajuda/fabricas';

// Um teste por cada falha encontrada na verificação de 1 de Janeiro de 2027.

type Utilizador = Awaited<ReturnType<typeof criarUtilizador>>;
let dono: Utilizador, ana: Utilizador, bruno: Utilizador, admin: Utilizador;
const IBAN = 'AO06000600009131542530128';
const OUTRO_IBAN = 'AO06000600008230819630107';

beforeEach(async () => {
  await limparBd();
  limparEmails();
  [dono, ana, bruno] = [await criarUtilizador(), await criarUtilizador(), await criarUtilizador()];
  admin = await criarUtilizador({ papel: 'ADMIN' });
});

const evento = (preco = 0) => criarEventoDemo({ donoId: dono.id, tipos: [{ nome: 'Normal', preco, lugares: 50 }] });
async function comprar(e: Awaited<ReturnType<typeof evento>>, quantidade: number) {
  const p = await criarPedido(ana.id, [{ eventoId: e.slug, tipoId: tipoDe(e).id, quantidade }]);
  if (p.total === 0) await iniciarPagamento(ana.id, { pedidoId: p.id, metodo: 'REFERENCIA' });
  return p;
}
const formulario = (e: Awaited<ReturnType<typeof evento>>, mudar: Record<string, unknown> = {}) => esquemaEdicao.parse({
  organizador: e.nomeOrganizador, nome: e.titulo, palavrasChave: 'teste', contacto: '922222222', email: 'org@teste.ao', iban: IBAN,
  descricao: e.descricao, videos: [],
  sessoes: [{ data: '2030-05-10', horaInicio: '09:00', horaFim: '17:00', local: 'Luanda', categoria: 'teste', formato: 'Presencial' }],
  ingressos: e.tiposIngresso.map((t) => ({ id: t.id, nome: t.nome, preco: t.preco, lugares: t.lugares, limiteCompra: t.limiteCompra })),
  ...mudar,
});

describe('transferência', () => {
  it('quem transferiu deixa de ler o código novo', async () => {
    const p = await comprar(await evento(), 2);
    const [primeiro] = await ingressosDoPedido(ana.id, p.id);
    await transferirIngresso(ana.id, primeiro.codigo, bruno.email);
    expect(await ingressosDoPedido(ana.id, p.id)).toHaveLength(1);
  });

  it('não devolve o direito a mais ingressos gratuitos', async () => {
    const e = await evento();
    await bd.tipoIngresso.update({ where: { id: tipoDe(e).id }, data: { limiteCompra: 1 } });
    const p = await comprar(e, 1);
    await transferirIngresso(ana.id, (await ingressosDoPedido(ana.id, p.id))[0].codigo, bruno.email);
    expect((await erroDeAsync(comprar(e, 1))).estado).toBe(422);
  });
});

describe('moderação', () => {
  it('a descrição de um evento publicado só muda depois de aprovada', async () => {
    const e = await evento();
    const r = await editarEvento(e.slug, dono, formulario(e, { descricao: 'Texto novo que ainda ninguém reviu.', ligacaoAcesso: 'https://meet.exemplo.ao/x' }), null, []);
    expect(r.pendente).toBe(true);
    const antes = await bd.evento.findUniqueOrThrow({ where: { id: e.id } });
    expect([antes.descricao, antes.ligacaoAcesso]).toEqual([e.descricao, null]);
    expect((await obterEventoParaEditar(e.slug, dono)).descricao).toBe('Texto novo que ainda ninguém reviu.');
    await decidirAlteracao(e.slug, true);
    const depois = await bd.evento.findUniqueOrThrow({ where: { id: e.id } });
    expect([depois.descricao, depois.ligacaoAcesso]).toEqual(['Texto novo que ainda ninguém reviu.', 'https://meet.exemplo.ao/x']);
  });
});

describe('gestão', () => {
  it('não arquiva um evento com ingressos válidos', async () => {
    const e = await evento();
    await comprar(e, 1);
    expect((await erroDeAsync(decidirEvento(e.slug, 'ARQUIVADO'))).estado).toBe(409);
  });

  it('não oferece ingressos de um evento terminado', async () => {
    const e = await evento();
    await bd.sessaoEvento.updateMany({ where: { eventoId: e.id }, data: { data: new Date('2020-01-01') } });
    await bd.evento.update({ where: { id: e.id }, data: { dataInicio: new Date('2020-01-01') } });
    expect((await erroDeAsync(oferecerIngressos(e.slug, dono.id, { tipoId: tipoDe(e).id, quantidade: 1, email: 'a@b.ao' }))).estado).toBe(409);
  });

  it('uma conta suspensa não entra e as vendas param', async () => {
    const e = await evento();
    await suspenderConta(dono.id, true, admin.id);
    expect((await erroDeAsync(autenticarUtilizador(dono.email, PALAVRA_PASSE_TESTE))).estado).toBe(403);
    expect((await bd.evento.findUniqueOrThrow({ where: { id: e.id } })).vendasEncerradas).toBe(true);
    expect((await erroDeAsync(suspenderConta(admin.id, true, admin.id))).estado).toBe(403);
    await suspenderConta(dono.id, false, admin.id);
    await expect(autenticarUtilizador(dono.email, PALAVRA_PASSE_TESTE)).resolves.toBeTruthy();
  });
});

describe('dinheiro', () => {
  it('o IBAN pode ser corrigido depois do evento e volta a pedir verificação', async () => {
    const e = await evento();
    await verificarIdentidade(dono.id);
    await bd.evento.update({ where: { id: e.id }, data: { dataInicio: new Date('2020-01-01') } });
    await alterarIban(e.slug, dono, OUTRO_IBAN);
    expect((await bd.utilizador.findUniqueOrThrow({ where: { id: dono.id } })).identidadeVerificadaEm).toBeNull();
    expect((await erroDeAsync(alterarIban(e.slug, dono, `AO06${'1'.repeat(21)}`))).estado).toBe(422);
    expect(ibanComControloCerto(IBAN)).toBe(true);
  });

  it('um reembolso depois do repasse é descontado no seguinte', async () => {
    const vender = async () => {
      const e = await evento(1000);
      const p = await comprar(e, 2);
      const pag = await iniciarPagamento(ana.id, { pedidoId: p.id, metodo: 'REFERENCIA' });
      const { aplicarEstadoExterno } = await import('@/servidor/servicos/pagamentos');
      await aplicarEstadoExterno(pag.id, 'CONFIRMADO');
      await bd.evento.update({ where: { id: e.id }, data: { dataInicio: new Date('2020-01-01'), dataFim: null } });
      await bd.sessaoEvento.updateMany({ where: { eventoId: e.id }, data: { data: new Date('2020-01-01') } });
      return e;
    };
    const primeiro = await vender();
    await verificarIdentidade(dono.id);
    await registarRepasse(primeiro.id, 'TRF-1', 1800);
    const ingresso = await bd.ingresso.findFirstOrThrow({ where: { eventoId: primeiro.id } });
    await anularIngresso(ingresso.codigo, 'reclamação', true);
    const segundo = await vender();
    const conta = (await listarContasEventos()).find((c) => c.eventoId === segundo.id)!;
    expect([conta.divida, conta.porPagar.liquido]).toEqual([900, 900]);
    await registarRepasse(segundo.id, 'TRF-2', 900);
    expect(await bd.devolucao.count({ where: { dividaDescontadaEm: null, dividaOrganizador: { gt: 0 } } })).toBe(0);
  });

  it('recusa palavras-passe fáceis', () => {
    const tentar = (palavraPasse: string) => esquemaRedefinicao.safeParse({ token: 'x'.repeat(30), palavraPasse }).success;
    expect([tentar('12345678'), tentar('password123'), tentar('aaaaaaaa'), tentar('Semba#2027forte')]).toEqual([false, false, false, true]);
  });
});
