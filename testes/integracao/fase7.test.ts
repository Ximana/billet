import { beforeEach, describe, expect, it, vi } from 'vitest';
import { podeCriarEventos } from '@/servidor/piloto';
import { acompanhamento, verificarProntidao } from '@/servidor/servicos/lancamento';
import { limparBd } from '../ajuda/bd';
import { criarEventoDemo, criarUtilizador } from '../ajuda/fabricas';

beforeEach(async () => {
  await limparBd();
  vi.unstubAllEnvs();
});

const u = (email: string, papel = 'UTILIZADOR') => ({ email, papel });

describe('lançamento gradual', () => {
  it('sem lista, todos criam eventos', () => {
    vi.stubEnv('ORGANIZADORES_PILOTO', '');
    expect(podeCriarEventos(u('a@x.ao'))).toBe(true);
  });
  it('com lista, só os convidados e os administradores', () => {
    vi.stubEnv('ORGANIZADORES_PILOTO', ' Piloto@X.ao , outro@x.ao');
    expect(podeCriarEventos(u('piloto@x.ao'))).toBe(true);
    expect(podeCriarEventos(u('a@x.ao'))).toBe(false);
    expect(podeCriarEventos(u('a@x.ao', 'ADMIN'))).toBe(true);
  });
});

describe('prontidão', () => {
  const estado = async (titulo: string) => (await verificarProntidao()).find((v) => v.titulo === titulo)!.estado;

  it('aponta pagamentos simulados e tarefas que nunca correram', async () => {
    expect(await estado('Pagamentos reais')).toBe('falha');
    expect(await estado('Tarefas agendadas')).toBe('falha');
  });
  it('detecta a palavra-passe publicada numa conta de demonstração', async () => {
    expect(await estado('Palavra-passe publicada')).toBe('ok');
    const conta = await criarUtilizador({ email: 'paulo@billetangola.ao' });
    const { default: bcrypt } = await import('bcryptjs');
    const { bd } = await import('../ajuda/bd');
    await bd.utilizador.update({ where: { id: conta.id }, data: { palavraPasseHash: await bcrypt.hash('Billet#2027', 4) } });
    expect(await estado('Palavra-passe publicada')).toBe('falha');
  });
  it('reconhece os eventos da semente sem os alterar', async () => {
    const dono = await criarUtilizador();
    const evento = await criarEventoDemo({ donoId: dono.id });
    const { bd } = await import('../ajuda/bd');
    await bd.evento.update({ where: { id: evento.id }, data: { iban: 'AO06000000000000000000000' } });
    expect(await estado('Eventos de demonstração')).toBe('aviso');
  });
  it('o acompanhamento começa sem alertas', async () => {
    expect((await acompanhamento()).every((i) => !i.atencao)).toBe(true);
  });
});
