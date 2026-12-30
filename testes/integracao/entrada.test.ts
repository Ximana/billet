import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { consultarPagamento, iniciarPagamento } from '@/servidor/servicos/pagamentos';
import { extrairCodigo, resumoEntrada, validarIngresso } from '@/servidor/servicos/ingressos';
import { entrarVendaPorta, iniciarVendaPorta, obterVendaPorta } from '@/servidor/servicos/porta';
import { actualizarEspaco, alterarEstadoMeuEspaco, contactarEspaco, criarEspaco, decidirEspaco, listarEspacos, obterContactoEspaco, obterEspaco } from '@/servidor/servicos/espacos';
import { esquemaEspaco } from '@/servidor/validacao/esquemas';
import { bd, limparBd } from '../ajuda/bd';
import { emailsEnviados, limparEmails } from '../ajuda/emails';
import { erroDeAsync } from '../ajuda/erros';
import { criarEventoDemo, criarUtilizador, tipoDe } from '../ajuda/fabricas';
import { imagemPng } from '../ajuda/ficheiros';

type Utilizador = Awaited<ReturnType<typeof criarUtilizador>>;
let dono: Utilizador;
let outro: Utilizador;
let evento: Awaited<ReturnType<typeof criarEventoDemo>>;

const avancar = (ms: number) => {
  if (!vi.isFakeTimers()) vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(Date.now() + ms);
};
const ingressoDe = async (pedidoId: string) => bd.ingresso.findFirstOrThrow({ where: { pedidoId } });
async function vendaPagaNaPorta(quantidade = 2, extra: { email?: string; contacto?: string } = {}) {
  const pedido = await iniciarVendaPorta(dono, evento.slug, { tipoId: tipoDe(evento).id, quantidade, ...extra });
  const pag = await iniciarPagamento(dono.id, { pedidoId: pedido.id, metodo: 'MULTICAIXA_EXPRESS', telemovel: '923456789' });
  avancar(9000);
  await consultarPagamento(dono.id, pag.id);
  return pedido;
}

// A porta só aceita no dia do evento (as fábricas criam-no a 10/05/2030).
beforeEach(() => vi.useFakeTimers({ toFake: ['Date'], now: new Date('2030-05-10T10:00:00Z') }));
afterEach(() => vi.useRealTimers());

beforeEach(async () => {
  await limparBd();
  limparEmails();
  dono = await criarUtilizador();
  outro = await criarUtilizador();
  evento = await criarEventoDemo({ donoId: dono.id, tipos: [{ nome: 'Normal', preco: 5000, lugares: 10 }] });
});

describe('leitor de entrada', () => {
  it('extrai o código de texto solto ou de uma ligação', () => {
    expect(extrairCodigo('https://x.ao/bilhete/blt-abcdefgh23')).toBe('BLT-ABCDEFGH23');
    expect(extrairCodigo('lixo')).toBeNull();
  });

  it('valida uma vez e invalida o QR; segunda leitura é recusada', async () => {
    const pedido = await vendaPagaNaPorta(1);
    const { codigo } = await ingressoDe(pedido.id);
    const r = await validarIngresso(dono, codigo, evento.slug);
    expect(r).toMatchObject({ valido: true, codigo });
    expect((await erroDeAsync(validarIngresso(dono, codigo, evento.slug))).estado).toBe(409);
  });

  it('só o organizador valida, só o ingresso deste evento e só códigos que existem', async () => {
    const pedido = await vendaPagaNaPorta(1);
    const { codigo } = await ingressoDe(pedido.id);
    expect((await erroDeAsync(validarIngresso(outro, codigo))).estado).toBe(403);
    const outroEvento = await criarEventoDemo({ donoId: dono.id, tipos: [{ nome: 'Normal', preco: 5000, lugares: 10 }] });
    expect((await erroDeAsync(validarIngresso(dono, codigo, outroEvento.slug))).estado).toBe(403);
    expect((await erroDeAsync(validarIngresso(dono, 'BLT-AAAAAAAAAA', evento.slug))).estado).toBe(404);
    // Nada foi gasto pelas tentativas falhadas.
    await validarIngresso(dono, codigo, evento.slug);
  });

  it('o resumo conta quem já entrou', async () => {
    const pedido = await vendaPagaNaPorta(3);
    const { codigo } = await ingressoDe(pedido.id);
    await validarIngresso(dono, codigo, evento.slug);
    expect(await resumoEntrada(dono, evento.slug)).toMatchObject({ total: 3, entraram: 1 });
    expect((await erroDeAsync(resumoEntrada(outro, evento.slug))).estado).toBe(404);
  });
});

describe('comprar na porta', () => {
  it('reserva, só emite ingressos depois do pagamento e não os põe na conta do organizador', async () => {
    const pedido = await iniciarVendaPorta(dono, evento.slug, { tipoId: tipoDe(evento).id, quantidade: 2 });
    expect((await obterVendaPorta(dono, evento.slug, pedido.id)).ingressos).toHaveLength(0);
    const pag = await iniciarPagamento(dono.id, { pedidoId: pedido.id, metodo: 'MULTICAIXA_EXPRESS', telemovel: '923456789' });
    avancar(9000);
    await consultarPagamento(dono.id, pag.id);
    const venda = await obterVendaPorta(dono, evento.slug, pedido.id);
    expect(venda).toMatchObject({ estado: 'PAGO', total: 10000 });
    expect(venda.ingressos).toHaveLength(2);
    const bd1 = await bd.ingresso.findMany({ where: { pedidoId: pedido.id } });
    expect(bd1.every((i) => i.utilizadorId === null && i.origem === 'PORTA')).toBe(true);
  });

  it('funciona com as vendas online encerradas, mas não em eventos de outros', async () => {
    await bd.evento.update({ where: { id: evento.id }, data: { vendasEncerradas: true } });
    await vendaPagaNaPorta(1);
    expect((await erroDeAsync(iniciarVendaPorta(outro, evento.slug, { tipoId: tipoDe(evento).id, quantidade: 1 }))).estado).toBe(404);
  });

  it('não vende mais ingressos do que os lugares disponíveis', async () => {
    expect((await erroDeAsync(iniciarVendaPorta(dono, evento.slug, { tipoId: tipoDe(evento).id, quantidade: 11 }))).estado).toBe(409);
  });

  it('«entrar agora» invalida todos os QR da venda e não repete', async () => {
    const pedido = await vendaPagaNaPorta(2);
    expect(await entrarVendaPorta(dono, evento.slug, pedido.id)).toEqual({ entraram: 2 });
    const { codigo } = await ingressoDe(pedido.id);
    expect((await erroDeAsync(validarIngresso(dono, codigo, evento.slug))).estado).toBe(409);
    expect((await erroDeAsync(entrarVendaPorta(dono, evento.slug, pedido.id))).estado).toBe(409);
  });

  it('«entrar agora» antes de pago é recusado', async () => {
    const pedido = await iniciarVendaPorta(dono, evento.slug, { tipoId: tipoDe(evento).id, quantidade: 1 });
    expect((await erroDeAsync(entrarVendaPorta(dono, evento.slug, pedido.id))).estado).toBe(409);
  });

  it('envia o QR por email ao comprador só se o email foi indicado', async () => {
    await vendaPagaNaPorta(1);
    expect(emailsEnviados().filter((e) => e.para === dono.email)).toHaveLength(0);
    await vendaPagaNaPorta(1, { email: 'cliente@teste.ao' });
    expect(emailsEnviados().some((e) => e.para === 'cliente@teste.ao')).toBe(true);
  });
});

describe('lugares para evento', () => {
  const dados = (extra: Record<string, unknown> = {}) => esquemaEspaco.parse({
    nome: 'Salão Girassol', tipo: 'Salão de festas', descricao: 'Salão amplo com ar condicionado.', provincia: 'Luanda', cidade: 'Talatona',
    endereco: 'Rua das Flores', capacidade: 400, preco: 250000, comodidades: ['Palco'], contacto: '923456789', email: 'dono@teste.ao', ...extra,
  });

  it('exige foto; fica em análise, aparece depois de aprovado e pode ser filtrado', async () => {
    expect((await erroDeAsync(criarEspaco(dono.id, dados(), []))).estado).toBe(422);
    const e = await criarEspaco(dono.id, dados(), [imagemPng()]);
    expect(e.estado).toBe('PENDENTE');
    expect(await listarEspacos()).toHaveLength(0);
    expect(await obterEspaco(e.id)).toBeNull();
    expect((await obterEspaco(e.id, dono))?.id).toBe(e.id);
    await decidirEspaco(e.id, 'PUBLICADO');
    expect(await listarEspacos()).toHaveLength(1);
    expect(await listarEspacos({ provincia: 'Benguela' })).toHaveLength(0);
    expect(await listarEspacos({ capacidadeMin: 500 })).toHaveLength(0);
    expect(await listarEspacos({ precoMax: 100000 })).toHaveLength(0);
    expect(await listarEspacos({ q: 'girassol' })).toHaveLength(1);
    expect(await listarEspacos({ q: 'TALATONA' })).toHaveLength(1);
  });

  it('um espaço recusado volta a análise quando o dono o corrige', async () => {
    const e = await criarEspaco(dono.id, dados(), [imagemPng()]);
    await decidirEspaco(e.id, 'RECUSADO', 'Fotos pouco claras');
    const actual = await actualizarEspaco(e.id, dono.id, dados({ nome: 'Salão Girassol 2' }), [imagemPng('b.png')]);
    expect(actual.estado).toBe('PENDENTE');
    expect(actual.imagens).toHaveLength(2); // mantém a antiga (por omissão) e junta a nova
    expect((await erroDeAsync(actualizarEspaco(e.id, outro.id, dados(), []))).estado).toBe(404);
  });

  it('arquivar tira do catálogo e reactivar devolve-o no estado anterior', async () => {
    const e = await criarEspaco(dono.id, dados(), [imagemPng()]);
    await decidirEspaco(e.id, 'PUBLICADO');
    await alterarEstadoMeuEspaco(e.id, dono.id, 'ARQUIVAR');
    expect(await listarEspacos()).toHaveLength(0);
    await alterarEstadoMeuEspaco(e.id, dono.id, 'REACTIVAR');
    expect(await listarEspacos()).toHaveLength(1);
    expect((await erroDeAsync(alterarEstadoMeuEspaco(e.id, outro.id, 'ARQUIVAR'))).estado).toBe(404);
  });

  it('o contacto só existe para espaços publicados e o pedido vai por email ao proprietário', async () => {
    const e = await criarEspaco(dono.id, dados(), [imagemPng()]);
    expect(await obterContactoEspaco(e.id)).toBeNull();
    expect((await erroDeAsync(contactarEspaco({ ...outro, contacto: undefined }, e.id, { mensagem: 'Está livre a 20/12?' }))).estado).toBe(404);
    await decidirEspaco(e.id, 'PUBLICADO');
    expect(await obterContactoEspaco(e.id)).toMatchObject({ contacto: '923456789' });
    limparEmails();
    await contactarEspaco({ ...outro, contacto: undefined }, e.id, { mensagem: 'Está livre a 20/12?', pessoas: 100 });
    expect(emailsEnviados().some((m) => m.para === 'dono@teste.ao')).toBe(true);
  });
});
