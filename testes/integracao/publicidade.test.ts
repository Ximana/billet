import { beforeEach, describe, expect, it, vi } from 'vitest';
import { aplicarWebhook } from '@/servidor/servicos/pagamentos';
import { consultarPagamentoPublicidade, iniciarPagamentoPublicidade } from '@/servidor/servicos/pagamentosPublicidade';
import {
  accaoProposta, adicionarPropostas, criarCampanha, decidirCampanha, listarAnuncios, listarPropostasInfluenciador, listarRepasses,
  marcarRepasse, obterMinhaCampanha, registarPublicacaoRedes,
} from '@/servidor/servicos/campanhas';
import { decidirInfluenciador, guardarPerfil, listarInfluenciadores } from '@/servidor/servicos/influenciadores';
import { esquemaCampanha, esquemaInfluenciador } from '@/servidor/validacao/esquemas';
import { repartirCache } from '@/utilitarios/publicidade';
import { bd, limparBd } from '../ajuda/bd';
import { limparEmails, ultimoEmail } from '../ajuda/emails';
import { erroDeAsync } from '../ajuda/erros';
import { criarUtilizador, obterCategoriaTeste } from '../ajuda/fabricas';
import { imagemPng } from '../ajuda/ficheiros';

type Utilizador = Awaited<ReturnType<typeof criarUtilizador>>;
let publicitador: Utilizador;
let artista: Utilizador;
let influenciadorId: string;

const dia = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
const avancar = (ms: number) => {
  if (!vi.isFakeTimers()) vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(Date.now() + ms);
};
const dadosCampanha = async (extra: Record<string, unknown> = {}) => {
  const cat = await obterCategoriaTeste();
  return esquemaCampanha.parse({
    organizador: 'Organizador', nome: 'Festival Publicitado', descricao: 'Descrição suficientemente longa.', local: 'Luanda',
    categoria: cat.slug, formato: 'Presencial', dataInicio: dia(10), dataFim: dia(11), horario: '09h00 - 17h00',
    contacto: '923456789', email: 'org@teste.ao', pacote: 'SITE', ...extra,
  });
};
const perfil = () => esquemaInfluenciador.parse({
  nomeArtistico: 'Ana Star', nicho: 'música', cidade: 'Luanda', descricao: 'Criadora de conteúdo sobre música e eventos.',
  seguidores: 12000, instagram: '@anastar', cacheBase: 50000,
});
const pagarServico = async (campanhaId: string) => {
  const pag = await iniciarPagamentoPublicidade(publicitador.id, { alvo: 'CAMPANHA', id: campanhaId, metodo: 'MULTICAIXA_EXPRESS', telemovel: '923456789' });
  avancar(9000);
  await consultarPagamentoPublicidade(publicitador.id, pag.id);
  return pag;
};

beforeEach(async () => {
  await limparBd();
  limparEmails();
  publicitador = await criarUtilizador();
  artista = await criarUtilizador();
  const p = await guardarPerfil(artista.id, perfil(), imagemPng('foto.png'));
  influenciadorId = p.id;
});

describe('influenciadores', () => {
  it('um perfil novo fica em análise e só aparece no catálogo depois de aprovado', async () => {
    expect((await bd.influenciador.findUniqueOrThrow({ where: { id: influenciadorId } })).estado).toBe('PENDENTE');
    expect(await listarInfluenciadores()).toHaveLength(0);
    await decidirInfluenciador(influenciadorId, 'APROVADO');
    expect(await listarInfluenciadores()).toHaveLength(1);
    expect(ultimoEmail()).toBeTruthy();
  });

  it('um perfil recusado e corrigido volta a análise; um suspenso não pode editar', async () => {
    await decidirInfluenciador(influenciadorId, 'RECUSADO', 'Foto inválida');
    await guardarPerfil(artista.id, perfil(), null);
    expect((await bd.influenciador.findUniqueOrThrow({ where: { id: influenciadorId } })).estado).toBe('PENDENTE');
    await decidirInfluenciador(influenciadorId, 'SUSPENSO', 'Abuso');
    expect((await erroDeAsync(guardarPerfil(artista.id, perfil(), null))).estado).toBe(409);
  });
});

describe('campanha e pagamento do serviço', () => {
  it('exige imagem e categoria válida', async () => {
    expect((await erroDeAsync((async () => criarCampanha(publicitador.id, await dadosCampanha(), null))())).estado).toBe(422);
    expect((await erroDeAsync((async () => criarCampanha(publicitador.id, await dadosCampanha({ categoria: 'nao-existe' }), imagemPng()))())).estado).toBe(422);
  });

  it('cria, paga, é aprovada e passa a aparecer nos anúncios', async () => {
    const c = await criarCampanha(publicitador.id, await dadosCampanha(), imagemPng());
    expect(c.estado).toBe('AGUARDA_PAGAMENTO');
    expect(await listarAnuncios()).toHaveLength(0);

    await pagarServico(c.id);
    expect((await obterMinhaCampanha(c.id, publicitador.id)).estado).toBe('EM_ANALISE');
    expect(await listarAnuncios()).toHaveLength(0);
    expect((await erroDeAsync(iniciarPagamentoPublicidade(publicitador.id, { alvo: 'CAMPANHA', id: c.id, metodo: 'REFERENCIA' }))).estado).toBe(409);

    await decidirCampanha(c.id, 'ACTIVA');
    const anuncios = await listarAnuncios();
    expect(anuncios).toHaveLength(1);
    expect((await erroDeAsync(decidirCampanha(c.id, 'ACTIVA'))).estado).toBe(409);
  });

  it('uma campanha recusada não aparece e o dono é avisado do motivo', async () => {
    const c = await criarCampanha(publicitador.id, await dadosCampanha(), imagemPng());
    await pagarServico(c.id);
    await decidirCampanha(c.id, 'RECUSADA', 'Conteúdo impróprio');
    expect(await listarAnuncios()).toHaveLength(0);
    expect(JSON.stringify(ultimoEmail())).toContain('Conteúdo impróprio');
  });

  it('só o dono paga a campanha', async () => {
    const c = await criarCampanha(publicitador.id, await dadosCampanha(), imagemPng());
    expect((await erroDeAsync(iniciarPagamentoPublicidade(artista.id, { alvo: 'CAMPANHA', id: c.id, metodo: 'REFERENCIA' }))).estado).toBe(404);
  });

  it('confirma pelo webhook (referência) e é idempotente', async () => {
    const c = await criarCampanha(publicitador.id, await dadosCampanha(), imagemPng());
    const pag = await iniciarPagamentoPublicidade(publicitador.id, { alvo: 'CAMPANHA', id: c.id, metodo: 'REFERENCIA' });
    const ref = (await bd.pagamentoPublicidade.findUniqueOrThrow({ where: { id: pag.id } })).referenciaExterna!;
    await aplicarWebhook(ref, 'CONFIRMADO');
    await aplicarWebhook(ref, 'CONFIRMADO');
    expect((await obterMinhaCampanha(c.id, publicitador.id)).estado).toBe('EM_ANALISE');
  });

  it('as publicações nas redes respeitam o limite do pacote', async () => {
    const c = await criarCampanha(publicitador.id, await dadosCampanha({ pacote: 'SITE_REDES' }), imagemPng());
    await pagarServico(c.id);
    await decidirCampanha(c.id, 'ACTIVA');
    for (let i = 0; i < 3; i++) await registarPublicacaoRedes(c.id);
    expect((await erroDeAsync(registarPublicacaoRedes(c.id))).estado).toBe(409);
  });
});

describe('negociação com o influenciador', () => {
  async function campanhaActiva() {
    await decidirInfluenciador(influenciadorId, 'APROVADO');
    const c = await criarCampanha(publicitador.id, await dadosCampanha({ influenciadores: [{ id: influenciadorId, cache: 40000 }] }), imagemPng());
    await pagarServico(c.id);
    const proposta = await bd.proposta.findFirstOrThrow({ where: { campanhaId: c.id } });
    return { c, proposta };
  }

  it('o influenciador só vê propostas depois de a campanha ser paga', async () => {
    await decidirInfluenciador(influenciadorId, 'APROVADO');
    const c = await criarCampanha(publicitador.id, await dadosCampanha({ influenciadores: [{ id: influenciadorId }] }), imagemPng());
    expect(await listarPropostasInfluenciador(artista.id)).toHaveLength(0);
    await pagarServico(c.id);
    expect(await listarPropostasInfluenciador(artista.id)).toHaveLength(1);
  });

  it('respeita a vez de cada parte', async () => {
    const { proposta } = await campanhaActiva();
    // A oferta inicial é do publicitador: ele não pode aceitar a própria oferta.
    expect((await erroDeAsync(accaoProposta(proposta.id, publicitador.id, { accao: 'ACEITAR' }))).estado).toBe(409);
    await accaoProposta(proposta.id, artista.id, { accao: 'CONTRAPROPOR', valor: 60000 });
    expect((await erroDeAsync(accaoProposta(proposta.id, artista.id, { accao: 'ACEITAR' }))).estado).toBe(409);
    await accaoProposta(proposta.id, publicitador.id, { accao: 'CONTRAPROPOR', valor: 50000 });
    await accaoProposta(proposta.id, artista.id, { accao: 'ACEITAR' });
    expect((await bd.proposta.findUniqueOrThrow({ where: { id: proposta.id } })).cache).toBe(50000);
  });

  it('um estranho não acede à proposta', async () => {
    const { proposta } = await campanhaActiva();
    const estranho = await criarUtilizador();
    const e = await erroDeAsync(accaoProposta(proposta.id, estranho.id, { accao: 'MENSAGEM', texto: 'olá' }));
    expect([403, 404]).toContain(e.estado);
  });

  it('paga o cachê, e a Billet fica com a comissão e repassa o resto', async () => {
    const { proposta } = await campanhaActiva();
    // Sem aceitação não há pagamento.
    expect((await erroDeAsync(iniciarPagamentoPublicidade(publicitador.id, { alvo: 'PROPOSTA', id: proposta.id, metodo: 'REFERENCIA' }))).estado).toBe(409);
    await accaoProposta(proposta.id, artista.id, { accao: 'ACEITAR' });

    const pag = await iniciarPagamentoPublicidade(publicitador.id, { alvo: 'PROPOSTA', id: proposta.id, metodo: 'MULTICAIXA_EXPRESS', telemovel: '923456789' });
    expect(pag.montante).toBe(40000);
    avancar(9000);
    await consultarPagamentoPublicidade(publicitador.id, pag.id);
    expect((await bd.proposta.findUniqueOrThrow({ where: { id: proposta.id } })).estado).toBe('PAGA');

    const repasses = await listarRepasses();
    expect(repasses).toHaveLength(1);
    const { comissao, influenciador } = repartirCache(40000);
    expect(repasses[0]).toMatchObject({ cache: 40000, comissao, aRepassar: influenciador });

    // Sem aprovar a campanha não há repasse.
    expect((await erroDeAsync(marcarRepasse(proposta.id))).estado).toBe(409);
    await decidirCampanha(proposta.campanhaId, 'ACTIVA');
    // Sem publicação também não.
    expect((await erroDeAsync(marcarRepasse(proposta.id))).estado).toBe(409);
    await accaoProposta(proposta.id, artista.id, { accao: 'PUBLICAR', ligacao: 'https://instagram.com/p/abc' });
    await marcarRepasse(proposta.id);
    expect((await erroDeAsync(marcarRepasse(proposta.id))).estado).toBe(409);
    expect((await erroDeAsync(accaoProposta(proposta.id, publicitador.id, { accao: 'CANCELAR' }))).estado).toBe(409);
  });

  it('limita o número de influenciadores e não duplica propostas', async () => {
    await decidirInfluenciador(influenciadorId, 'APROVADO');
    const c = await criarCampanha(publicitador.id, await dadosCampanha({ influenciadores: [{ id: influenciadorId }] }), imagemPng());
    const e = await erroDeAsync(adicionarPropostas(c.id, publicitador.id, [{ id: influenciadorId }]));
    expect([409, 422]).toContain(e.estado);
  });
});

describe('campanha recusada com dinheiro pago', () => {
  it('pacote e cachê ficam a reembolsar e saem dos repasses', async () => {
    await decidirInfluenciador(influenciadorId, 'APROVADO');
    const c = await criarCampanha(publicitador.id, await dadosCampanha({ influenciadores: [{ id: influenciadorId }] }), imagemPng());
    await pagarServico(c.id);
    const proposta = await bd.proposta.findFirstOrThrow({ where: { campanhaId: c.id } });
    await accaoProposta(proposta.id, artista.id, { accao: 'ACEITAR' });
    const pag = await iniciarPagamentoPublicidade(publicitador.id, { alvo: 'PROPOSTA', id: proposta.id, metodo: 'REFERENCIA' });
    await aplicarWebhook((await bd.pagamentoPublicidade.findUniqueOrThrow({ where: { id: pag.id } })).referenciaExterna!, 'CONFIRMADO');

    await decidirCampanha(c.id, 'RECUSADA', 'Conteúdo não permitido.');

    expect((await bd.pagamentoPublicidade.findMany({ where: { campanhaId: c.id, reembolsoPedidoEm: { not: null } } }))).toHaveLength(2);
    expect(await listarRepasses()).toHaveLength(0);
    expect((await bd.proposta.findUniqueOrThrow({ where: { id: proposta.id } })).estado).toBe('CANCELADA');
  });
});
