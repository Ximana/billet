import { beforeEach, describe, expect, it, vi } from 'vitest';
import { limitar } from '@/servidor/limitador';
import { criarPedido } from '@/servidor/servicos/pedidos';
import { listarDestaques, listarResumos, obterEventoPublicado, oferecerIngressos } from '@/servidor/servicos/eventos';
import { confirmarCodigoAcesso, enviarCodigoAcesso, exigeCodigo } from '@/servidor/autenticacao/doisFactores';
import { enviarEmail } from '@/servidor/email';
import { bd, limparBd } from '../ajuda/bd';
import { criarEventoDemo, criarUtilizador, tipoDe } from '../ajuda/fabricas';

beforeEach(async () => {
  await limparBd();
  vi.mocked(enviarEmail).mockClear();
});

const cenario = async (lugares = 30) => {
  const dono = await criarUtilizador();
  const comprador = await criarUtilizador();
  const evento = await criarEventoDemo({ donoId: dono.id, tipos: [{ nome: 'Normal', preco: 1000, lugares }] });
  const item = (quantidade: number) => [{ eventoId: evento.slug, tipoId: tipoDe(evento).id, quantidade }];
  return { dono, comprador, evento, item };
};
const reservados = async (id: string) => (await bd.tipoIngresso.findUniqueOrThrow({ where: { id } })).reservados;
const passado = async (eventoId: string) => {
  const d = new Date('2020-01-01T00:00:00Z');
  await bd.evento.update({ where: { id: eventoId }, data: { dataInicio: d, destaque: true } });
  await bd.sessaoEvento.updateMany({ where: { eventoId }, data: { data: d } });
};

describe('eventos terminados', () => {
  it('não aceitam compras (nem à porta) e saem das listas', async () => {
    const { dono, comprador, evento, item } = await cenario();
    await passado(evento.id);
    await expect(criarPedido(comprador.id, item(1))).rejects.toThrow('já terminou');
    await expect(criarPedido(dono.id, item(1), { porta: { operadorEhAdmin: false } })).rejects.toThrow('já terminou');
    expect((await listarResumos()).total).toBe(0);
    expect(await listarDestaques()).toHaveLength(0);
    expect((await obterEventoPublicado(evento.slug))?.terminado).toBe(true);
  });
});

describe('uma reserva pendente por conta e evento', () => {
  it('o novo pedido substitui o anterior, sem acumular lugares', async () => {
    const { comprador, evento, item } = await cenario();
    const primeiro = await criarPedido(comprador.id, item(10));
    await criarPedido(comprador.id, item(8));
    expect(await reservados(tipoDe(evento).id)).toBe(8);
    expect((await bd.pedido.findUniqueOrThrow({ where: { id: primeiro.id } })).estado).toBe('EXPIRADO');
  });

  it('pedidos simultâneos da mesma conta ficam com uma só reserva', async () => {
    const { comprador, evento, item } = await cenario();
    await Promise.all([criarPedido(comprador.id, item(5)), criarPedido(comprador.id, item(5)), criarPedido(comprador.id, item(5))]);
    expect(await reservados(tipoDe(evento).id)).toBe(5);
  });

  it('não afecta outras contas nem as vendas à porta', async () => {
    const { dono, comprador, evento, item } = await cenario();
    await criarPedido(comprador.id, item(2));
    await criarPedido((await criarUtilizador()).id, item(2));
    await criarPedido(dono.id, item(1), { porta: { operadorEhAdmin: false } });
    await criarPedido(dono.id, item(1), { porta: { operadorEhAdmin: false } });
    expect(await reservados(tipoDe(evento).id)).toBe(6);
  });

  it('se o novo pedido falhar, a reserva anterior mantém-se', async () => {
    const { comprador, evento, item } = await cenario(5);
    await criarPedido(comprador.id, item(3));
    await expect(criarPedido(comprador.id, item(9))).rejects.toThrow();
    expect(await reservados(tipoDe(evento).id)).toBe(3);
  });
});

describe('limitador partilhado', () => {
  it('conta na base de dados, mesmo com pedidos simultâneos, e recomeça no fim da janela', async () => {
    const r = await Promise.allSettled(Array.from({ length: 6 }, () => limitar('x', 4, 60_000)));
    expect(r.filter((x) => x.status === 'fulfilled')).toHaveLength(4);
    await expect(limitar('x', 4, 60_000)).rejects.toMatchObject({ estado: 429 });
    await bd.limite.update({ where: { chave: 'x' }, data: { expiraEm: new Date(Date.now() - 1) } });
    await expect(limitar('x', 4, 60_000)).resolves.toBeUndefined();
  });
});

describe('limite diário de ofertas', () => {
  it('não deixa passar de 200 ingressos em 24 horas', async () => {
    const { dono, evento } = await cenario(500);
    const oferta = (quantidade: number) => ({ tipoId: tipoDe(evento).id, quantidade, email: 'convidado@teste.ao' });
    await oferecerIngressos(evento.slug, dono.id, oferta(150));
    await expect(oferecerIngressos(evento.slug, dono.id, oferta(51))).rejects.toThrow('24 horas');
    await oferecerIngressos(evento.slug, dono.id, oferta(50));
    expect(await bd.ingresso.count({ where: { oferecidoPorId: dono.id } })).toBe(200);
  });
});

describe('segundo factor dos administradores', () => {
  const codigoEnviado = () => {
    const chamada = vi.mocked(enviarEmail).mock.calls.at(-1)!;
    const mensagem = typeof chamada[1] === 'function' ? chamada[1]('pt-AO') : chamada[1];
    return /\d{6}/.exec(mensagem.assunto)![0];
  };
  const outro = (c: string) => String((Number(c) + 1) % 1_000_000).padStart(6, '0');

  it('só se aplica a administradores e quando activado', () => {
    expect(exigeCodigo({ papel: 'ADMIN' })).toBe(false);
    vi.stubEnv('ADMIN_DOIS_FACTORES', 'true');
    expect(exigeCodigo({ papel: 'ADMIN' })).toBe(true);
    expect(exigeCodigo({ papel: 'UTILIZADOR' })).toBe(false);
  });

  it('o código serve uma só vez e esgota-se após 5 tentativas', async () => {
    const admin = await criarUtilizador({ papel: 'ADMIN' });
    await enviarCodigoAcesso(admin);
    const codigo = codigoEnviado();
    await expect(confirmarCodigoAcesso(admin.id, outro(codigo))).rejects.toMatchObject({ estado: 401 });
    await confirmarCodigoAcesso(admin.id, codigo);
    await expect(confirmarCodigoAcesso(admin.id, codigo)).rejects.toMatchObject({ estado: 401 });

    await enviarCodigoAcesso(admin);
    const novo = codigoEnviado();
    for (let i = 0; i < 5; i++) await expect(confirmarCodigoAcesso(admin.id, outro(novo))).rejects.toThrow();
    await expect(confirmarCodigoAcesso(admin.id, novo)).rejects.toThrow();
  });
});

describe('mensagens novas em inglês', () => {
  it('traduz as frases montadas no servidor', async () => {
    const { traduzirFrase } = await import('@/i18n/traduzir');
    expect(traduzirFrase('en', 'O evento «Festa» já terminou.')).toBe('The event “Festa” has ended.');
    expect(traduzirFrase('en', 'O seu código de acesso é 012345.')).toBe('Your access code is 012345.');
  });
});

describe('vídeos enviados directamente', () => {
  it('só aceita ficheiros da própria conta, existentes e ainda não usados', async () => {
    const { v2: cloudinary } = await import('cloudinary');
    const { assinarEnvioVideo, validarVideosCarregados } = await import('@/servidor/armazenamento/directo');
    expect(assinarEnvioVideo('eu')).toEqual({ directo: false });
    vi.stubEnv('CLOUDINARY_URL', 'cloudinary://chave:segredo@nuvem');
    const a = assinarEnvioVideo('eu');
    if (!a.directo) throw new Error('devia assinar');
    expect(a.campos.public_id).toMatch(/^eu-/);
    const recurso = vi.spyOn(cloudinary.api, 'resource').mockResolvedValue({ bytes: 1000 } as never);
    const url = `https://res.cloudinary.com/nuvem/video/upload/v1/${a.campos.folder}/${a.campos.public_id}.mp4`;
    await expect(validarVideosCarregados([url], 'eu')).resolves.toBeUndefined();
    await expect(validarVideosCarregados([url], 'outro')).rejects.toThrow('não é válido');
    await expect(validarVideosCarregados([url.replace('nuvem/', 'alheia/')], 'eu')).rejects.toThrow('não é válido');
    await expect(validarVideosCarregados([url, url], 'eu')).rejects.toThrow('não é válido');
    recurso.mockRejectedValue(new Error('404'));
    await expect(validarVideosCarregados([url], 'eu')).rejects.toThrow('não é válido');
    recurso.mockRestore();
  });
});
