import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { listarMeusIngressos, obterQrSvg, validarIngresso } from '@/servidor/servicos/ingressos';
import { bd, limparBd } from '../ajuda/bd';
import { erroDeAsync } from '../ajuda/erros';
import { criarEventoDemo, criarUtilizador, tipoDe } from '../ajuda/fabricas';

type Utilizador = Awaited<ReturnType<typeof criarUtilizador>>;

let dono: Utilizador;
let cliente: Utilizador;
let evento: Awaited<ReturnType<typeof criarEventoDemo>>;

const novoIngresso = (codigo: string, utilizadorId: string | null = cliente.id) =>
  bd.ingresso.create({ data: { codigo, eventoId: evento.id, tipoIngressoId: tipoDe(evento).id, utilizadorId } });

// A porta só aceita no dia do evento (as fábricas criam-no a 10/05/2030).
beforeEach(() => vi.useFakeTimers({ toFake: ['Date'], now: new Date('2030-05-10T10:00:00Z') }));
afterEach(() => vi.useRealTimers());

beforeEach(async () => {
  await limparBd();
  dono = await criarUtilizador();
  cliente = await criarUtilizador();
  evento = await criarEventoDemo({ donoId: dono.id });
});

describe('validarIngresso (controlo de acessos)', () => {
  it('o organizador valida e o ingresso fica marcado como usado', async () => {
    await novoIngresso('BLT-AAAAAAAAAA');
    const r = await validarIngresso(dono, 'BLT-AAAAAAAAAA');
    expect(r).toMatchObject({ valido: true, evento: evento.titulo, tipo: 'Normal' });
    expect((await bd.ingresso.findUniqueOrThrow({ where: { codigo: 'BLT-AAAAAAAAAA' } })).usadoEm).not.toBeNull();
  });

  it('só pode ser usado uma vez, mesmo com leituras simultâneas', async () => {
    await novoIngresso('BLT-BBBBBBBBBB');
    const resultados = await Promise.allSettled([
      validarIngresso(dono, 'BLT-BBBBBBBBBB'), validarIngresso(dono, 'BLT-BBBBBBBBBB'), validarIngresso(dono, 'BLT-BBBBBBBBBB'),
    ]);
    expect(resultados.filter((r) => r.status === 'fulfilled')).toHaveLength(1);
    const falha = resultados.find((r): r is PromiseRejectedResult => r.status === 'rejected')!;
    expect(falha.reason).toMatchObject({ estado: 409 });
    expect(falha.reason.message).toContain('já utilizado');
  });

  it('quem não organiza o evento recebe 403; um administrador pode validar', async () => {
    await novoIngresso('BLT-CCCCCCCCCC');
    expect(await erroDeAsync(validarIngresso(cliente, 'BLT-CCCCCCCCCC'))).toMatchObject({ estado: 403 });
    const admin = await criarUtilizador({ papel: 'ADMIN' });
    await expect(validarIngresso(admin, 'BLT-CCCCCCCCCC')).resolves.toMatchObject({ valido: true });
  });

  it('códigos inexistentes dão 404', async () => {
    expect(await erroDeAsync(validarIngresso(dono, 'BLT-ZZZZZZZZZZ'))).toMatchObject({ estado: 404 });
  });
});

describe('listarMeusIngressos', () => {
  it('devolve só os ingressos do utilizador (sem QR: este é pedido à parte, sob demanda)', async () => {
    const outro = await criarUtilizador();
    await novoIngresso('BLT-DDDDDDDDDD');
    await novoIngresso('BLT-EEEEEEEEEE', outro.id);
    await novoIngresso('BLT-FFFFFFFFFF', null);

    const meus = await listarMeusIngressos(cliente.id);
    expect(meus).toHaveLength(1);
    expect(meus[0]).toMatchObject({ codigo: 'BLT-DDDDDDDDDD', eventoId: evento.slug, titulo: evento.titulo, tipoNome: 'Normal', usado: false, origem: 'COMPRA' });
    expect(meus[0]).not.toHaveProperty('qr');
  });
});

describe('obterQrSvg', () => {
  it('gera um SVG leve para o dono do ingresso', async () => {
    await novoIngresso('BLT-GGGGGGGGGG');
    const svg = await obterQrSvg(cliente.id, 'BLT-GGGGGGGGGG');
    expect(svg).toContain('<svg');
    expect(svg.length).toBeLessThan(10_000);
  });

  it('não revela QR de ingressos de outras pessoas (404)', async () => {
    const outro = await criarUtilizador();
    await novoIngresso('BLT-HHHHHHHHHH');
    expect(await erroDeAsync(obterQrSvg(outro.id, 'BLT-HHHHHHHHHH'))).toMatchObject({ estado: 404 });
    expect(await erroDeAsync(obterQrSvg(cliente.id, 'BLT-NAOEXISTEX'))).toMatchObject({ estado: 404 });
  });
});
