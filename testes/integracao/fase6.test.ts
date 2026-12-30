import { beforeEach, describe, expect, it, vi } from 'vitest';
import { alertar } from '@/servidor/alertas';
import { enviarEmail } from '@/servidor/email';
import { Prisma } from '@prisma/client';
import { listarAlteracoesPendentes } from '@/servidor/servicos/edicao';
import { registarManutencao, verificarSaude } from '@/servidor/saude';
import { bd, limparBd } from '../ajuda/bd';
import { criarEventoDemo, criarUtilizador } from '../ajuda/fabricas';

beforeEach(async () => {
  await limparBd();
  vi.mocked(enviarEmail).mockClear();
});

describe('saúde', () => {
  it('distingue manutenção nunca feita, recente e atrasada', async () => {
    expect((await verificarSaude()).manutencao).toBe('nunca');
    await registarManutencao();
    expect(await verificarSaude()).toEqual({ ok: true, baseDeDados: true, manutencao: 'ok' });
    await registarManutencao(new Date(Date.now() - 20 * 60_000));
    expect((await verificarSaude()).ok).toBe(false);
  });
});

describe('alertas', () => {
  it('não envia sem destino', async () => {
    await alertar('/api/x', new Error('a'));
    expect(enviarEmail).not.toHaveBeenCalled();
  });
  it('envia uma vez por erro e nunca mais de dez por dia', async () => {
    vi.stubEnv('ALERTAS_EMAIL', 'equipa@billet.teste');
    await alertar('/api/x', new Error('a'));
    await alertar('/api/x', new Error('a'));
    expect(enviarEmail).toHaveBeenCalledTimes(1);
    for (let i = 0; i < 20; i++) await alertar('/api/x', new Error(`outro ${i}`));
    expect(vi.mocked(enviarEmail).mock.calls.length).toBe(10);
  });
});

describe('alterações por aprovar', () => {
  it('um «null» em JSON não faz cair a lista', async () => {
    const dono = await criarUtilizador();
    const evento = await criarEventoDemo({ donoId: dono.id });
    await bd.evento.updateMany({ where: { id: evento.id }, data: { alteracaoPendente: Prisma.JsonNull } });
    expect(await listarAlteracoesPendentes()).toEqual([]);
  });
});
