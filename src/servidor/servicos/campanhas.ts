import 'server-only';
import { POR_PAGINA_ADMIN, totalPaginas } from '@/utilitarios/paginacao';
import type { Prisma } from '@prisma/client';
import type { Anuncio, CampanhaGestao, EstadoCampanha, ParteNegociacao, PropostaVista } from '@/tipos';
import { MAX_INFLUENCIADORES_POR_CAMPANHA, COMISSAO_PERCENTAGEM, obterPacote, repartirCache } from '@/utilitarios/publicidade';
import { formatarKz } from '@/utilitarios/formatar';
import { bd } from '../bd';
import { ErroAplicacao, conflito, naoEncontrado } from '../erros';
import { apagarFicheiros, guardarFicheiro } from '../armazenamento';
import { enviarEmail, modelos } from '../email';
import type { DadosCampanha } from '../validacao/esquemas';
import { FORMATO_PARA_BD, FORMATO_PARA_UI, GRADIENTES, data, dia } from './eventos';

const incluirCampanha = {
  categoria: true,
  propostas: { include: { influenciador: true, campanha: true, mensagens: { orderBy: { criadoEm: 'asc' } } }, orderBy: { criadoEm: 'asc' } },
} satisfies Prisma.CampanhaInclude;
type CampanhaBD = Prisma.CampanhaGetPayload<{ include: typeof incluirCampanha }>;

const incluirProposta = { influenciador: true, campanha: true, mensagens: { orderBy: { criadoEm: 'asc' } } } satisfies Prisma.PropostaInclude;
type PropostaBD = Prisma.PropostaGetPayload<{ include: typeof incluirProposta }>;
const incluirPropostaCompleta = { ...incluirProposta, influenciador: { include: { utilizador: true } } } satisfies Prisma.PropostaInclude;
type PropostaCompleta = Prisma.PropostaGetPayload<{ include: typeof incluirPropostaCompleta }>;

const hoje = () => { const d = new Date(); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate())); };
const MS_DIA = 86_400_000;

// ---------- conversões ----------
type CampanhaBase = Prisma.CampanhaGetPayload<{ include: { categoria: true } }>;

export const paraAnuncio = (c: CampanhaBase): Anuncio => ({
  id: c.id, titulo: c.titulo, descricao: c.descricao, local: c.local, formato: FORMATO_PARA_UI[c.formato],
  categoria: c.categoria.slug, categoriaNome: c.categoria.nome,
  dataInicio: dia(c.dataInicio), dataFim: dia(c.dataFim), horario: c.horario, ligacao: c.ligacao ?? undefined,
  imagem: c.imagem, gradiente: c.gradiente, organizador: c.nomeOrganizador, pacote: c.pacote,
});

export function paraProposta(p: PropostaBD, eu: ParteNegociacao): PropostaVista {
  const { comissao, influenciador } = repartirCache(p.cache, p.comissaoPercentagem);
  return {
    id: p.id, estado: p.estado, cache: p.cache, ultimaOfertaPor: p.ultimaOfertaPor, comissaoPercentagem: p.comissaoPercentagem,
    comissao, valorInfluenciador: influenciador, repassadoEm: p.repassadoEm?.toISOString(), publicacaoUrl: p.publicacaoUrl ?? undefined,
    mensagens: p.mensagens.map((m) => ({ id: m.id, autor: m.autor, texto: m.texto, valor: m.valor ?? undefined, criadoEm: m.criadoEm.toISOString() })),
    influenciador: { id: p.influenciador.id, nomeArtistico: p.influenciador.nomeArtistico, nicho: p.influenciador.nicho, seguidores: p.influenciador.seguidores, foto: p.influenciador.foto ?? undefined },
    campanha: { id: p.campanha.id, titulo: p.campanha.titulo, dataInicio: dia(p.campanha.dataInicio), local: p.campanha.local },
    eu, podeAceitar: p.estado === 'ABERTA' && p.ultimaOfertaPor !== eu,
  };
}

const paraGestao = (c: CampanhaBD): CampanhaGestao => ({
  ...paraAnuncio(c), estado: c.estado, motivoRecusa: c.motivoRecusa ?? undefined, preco: c.preco, activaAte: c.activaAte?.toISOString(),
  redesIncluidas: obterPacote(c.pacote).publicacoesRedes, redesPublicadas: c.redesPublicadas,
  propostas: c.propostas.map((p) => paraProposta(p, 'PUBLICITADOR')), criadoEm: c.criadoEm.toISOString(),
});

// ---------- criação e gestão pelo publicitador ----------
async function validarInfluenciadores(itens: { id: string; cache?: number }[]) {
  const ids = [...new Set(itens.map((i) => i.id))];
  if (ids.length !== itens.length) throw new ErroAplicacao('Influenciador repetido.', 422, { influenciadores: 'Influenciador repetido.' });
  const encontrados = await bd.influenciador.findMany({ where: { id: { in: ids }, estado: 'APROVADO' } });
  if (encontrados.length !== ids.length) throw new ErroAplicacao('Um dos influenciadores já não está disponível.', 422, { influenciadores: 'Um dos influenciadores já não está disponível.' });
  return new Map(encontrados.map((i) => [i.id, i]));
}

function dadosProposta(itens: { id: string; cache?: number }[], influenciadores: Awaited<ReturnType<typeof validarInfluenciadores>>) {
  return itens.map((i) => {
    const cache = i.cache ?? influenciadores.get(i.id)!.cacheBase;
    return {
      influenciadorId: i.id, cache, ultimaOfertaPor: 'PUBLICITADOR' as const, comissaoPercentagem: COMISSAO_PERCENTAGEM,
      mensagens: { create: { autor: 'PUBLICITADOR' as const, texto: 'Proposta inicial.', valor: cache } },
    };
  });
}

export async function criarCampanha(donoId: string, d: DadosCampanha, imagem: File | null): Promise<CampanhaGestao> {
  const categoria = await bd.categoria.findUnique({ where: { slug: d.categoria } });
  if (!categoria) throw new ErroAplicacao('Categoria inválida.', 422, { categoria: 'Categoria inválida.' });
  if (!imagem || imagem.size === 0) throw new ErroAplicacao('Adicione a imagem do evento.', 422, { imagem: 'Adicione a imagem do evento.' });
  if (!imagem.type.startsWith('image/')) throw new ErroAplicacao('A imagem do evento tem de ser uma imagem.', 422, { imagem: 'A imagem do evento tem de ser uma imagem.' });
  if (data(d.dataFim) < hoje()) throw new ErroAplicacao('O evento já terminou. Escolha datas futuras.', 422, { dataFim: 'O evento já terminou. Escolha datas futuras.' });
  const influenciadores = await validarInfluenciadores(d.influenciadores);

  const url = await guardarFicheiro(imagem);
  try {
    const criada = await bd.campanha.create({
      data: {
        titulo: d.nome, descricao: d.descricao, local: d.local, formato: FORMATO_PARA_BD[d.formato], categoriaId: categoria.id,
        dataInicio: data(d.dataInicio), dataFim: data(d.dataFim), horario: d.horario, ligacao: d.ligacao ?? null,
        imagem: url, gradiente: GRADIENTES[Math.floor(Math.random() * GRADIENTES.length)],
        nomeOrganizador: d.organizador, emailOrganizador: d.email, contactoOrganizador: d.contacto,
        pacote: d.pacote, preco: obterPacote(d.pacote).preco, donoId,
        propostas: { create: dadosProposta(d.influenciadores, influenciadores) },
      },
      include: incluirCampanha,
    });
    return paraGestao(criada);
  } catch (e) {
    await apagarFicheiros([url]);
    throw e;
  }
}

export async function listarMinhasCampanhas(donoId: string): Promise<CampanhaGestao[]> {
  const l = await bd.campanha.findMany({ where: { donoId }, include: incluirCampanha, orderBy: { criadoEm: 'desc' }, take: 100 });
  return l.map(paraGestao);
}

export async function obterMinhaCampanha(id: string, donoId: string): Promise<CampanhaGestao> {
  const c = await bd.campanha.findFirst({ where: { id, donoId }, include: incluirCampanha });
  if (!c) throw naoEncontrado('Campanha não encontrada.');
  return paraGestao(c);
}

/** Uma proposta da campanha do utilizador (para a página de pagamento do cachê). */
export async function obterPropostaDoPublicitador(id: string, donoId: string): Promise<PropostaVista> {
  const p = await bd.proposta.findFirst({ where: { id, campanha: { donoId } }, include: incluirProposta });
  if (!p) throw naoEncontrado('Proposta não encontrada.');
  return paraProposta(p, 'PUBLICITADOR');
}

export async function adicionarPropostas(campanhaId: string, donoId: string, itens: { id: string; cache?: number }[]) {
  const c = await bd.campanha.findFirst({ where: { id: campanhaId, donoId }, include: { propostas: true } });
  if (!c) throw naoEncontrado('Campanha não encontrada.');
  if (c.estado === 'RECUSADA') throw conflito('Esta campanha foi recusada.');
  const activas = c.propostas.filter((p) => !['RECUSADA', 'CANCELADA'].includes(p.estado));
  if (activas.length + itens.length > MAX_INFLUENCIADORES_POR_CAMPANHA) {
    throw new ErroAplicacao(`Cada campanha pode ter no máximo ${MAX_INFLUENCIADORES_POR_CAMPANHA} influenciadores.`, 422, { influenciadores: `Cada campanha pode ter no máximo ${MAX_INFLUENCIADORES_POR_CAMPANHA} influenciadores.` });
  }
  if (itens.some((i) => c.propostas.some((p) => p.influenciadorId === i.id))) throw conflito('Já enviou uma proposta a um destes influenciadores.');
  const influenciadores = await validarInfluenciadores(itens);
  for (const p of dadosProposta(itens, influenciadores)) await bd.proposta.create({ data: { ...p, campanhaId } });
  if (c.estado !== 'AGUARDA_PAGAMENTO') await avisarNovasPropostas(campanhaId, itens.map((i) => i.id));
}

/** Os influenciadores só são avisados depois de o serviço estar pago (a campanha entra em análise). */
export async function avisarNovasPropostas(campanhaId: string, influenciadorIds?: string[]) {
  const propostas = await bd.proposta.findMany({
    where: { campanhaId, estado: 'ABERTA', ...(influenciadorIds && { influenciadorId: { in: influenciadorIds } }) },
    include: { influenciador: { include: { utilizador: true } }, campanha: true },
  });
  for (const p of propostas) {
    await enviarEmail(p.influenciador.utilizador.email, () => modelos.aviso({
      nome: p.influenciador.utilizador.nome, assunto: `Nova proposta: ${p.campanha.titulo}`, titulo: 'Recebeu uma proposta de publicidade',
      linhas: [`O evento «${p.campanha.titulo}» quer a sua divulgação. Oferta inicial: ${formatarKz(p.cache)}.`, 'Pode aceitar, recusar ou propor outro valor.'],
      accao: { rotulo: 'Ver a proposta', caminho: '/publicitar/influenciador' },
    }));
  }
}

// ---------- negociação ----------
type Accao =
  | { accao: 'ACEITAR' } | { accao: 'CANCELAR' } | { accao: 'PUBLICAR'; ligacao: string }
  | { accao: 'RECUSAR'; texto?: string } | { accao: 'CONTRAPROPOR'; valor: number; texto?: string } | { accao: 'MENSAGEM'; texto: string };

async function carregarProposta(id: string, utilizadorId: string): Promise<{ p: PropostaCompleta; eu: ParteNegociacao }> {
  const p = await bd.proposta.findUnique({ where: { id }, include: incluirPropostaCompleta });
  if (!p) throw naoEncontrado('Proposta não encontrada.');
  const eu: ParteNegociacao | null = p.campanha.donoId === utilizadorId ? 'PUBLICITADOR' : p.influenciador.utilizadorId === utilizadorId ? 'INFLUENCIADOR' : null;
  // Para quem não faz parte da negociação, a proposta «não existe». O influenciador só a vê com o serviço pago.
  if (!eu || (eu === 'INFLUENCIADOR' && !['EM_ANALISE', 'ACTIVA'].includes(p.campanha.estado))) throw naoEncontrado('Proposta não encontrada.');
  return { p, eu };
}

export async function accaoProposta(propostaId: string, utilizadorId: string, a: Accao): Promise<PropostaVista> {
  const { p, eu } = await carregarProposta(propostaId, utilizadorId);
  const outra: ParteNegociacao = eu === 'PUBLICITADOR' ? 'INFLUENCIADOR' : 'PUBLICITADOR';
  const aberta = p.estado === 'ABERTA';
  const fechada = ['RECUSADA', 'CANCELADA'].includes(p.estado);
  if (fechada) throw conflito('Esta negociação já terminou.');
  let resumo = '';

  switch (a.accao) {
    case 'PUBLICAR':
      if (eu !== 'INFLUENCIADOR') throw conflito('Só o influenciador indica a publicação.');
      if (p.estado !== 'PAGA' || p.repassadoEm) throw conflito('Só pode indicar a publicação de um cachê pago e ainda não repassado.');
      await bd.proposta.update({ where: { id: propostaId }, data: { publicacaoUrl: a.ligacao } });
      resumo = `Indicou a publicação: ${a.ligacao}`;
      break;
    case 'MENSAGEM':
      await bd.mensagemProposta.create({ data: { propostaId, autor: eu, texto: a.texto } });
      resumo = `Nova mensagem: «${a.texto}»`;
      break;
    case 'ACEITAR': {
      if (!aberta) throw conflito('Esta proposta já não está em negociação.');
      if (p.ultimaOfertaPor === eu) throw conflito('A oferta actual é sua. Aguarde a resposta da outra parte.');
      const r = await bd.proposta.updateMany({ where: { id: propostaId, estado: 'ABERTA', ultimaOfertaPor: outra, cache: p.cache }, data: { estado: 'ACEITE' } });
      if (r.count === 0) throw conflito('A proposta mudou entretanto. Actualize a página.');
      await bd.mensagemProposta.create({ data: { propostaId, autor: eu, texto: `Aceitou ${formatarKz(p.cache)}.` } });
      resumo = `Aceitou o valor de ${formatarKz(p.cache)}.${eu === 'INFLUENCIADOR' ? ' O publicitador já pode efectuar o pagamento.' : ''}`;
      break;
    }
    case 'CONTRAPROPOR': {
      if (!aberta) throw conflito('Esta proposta já não está em negociação.');
      if (p.ultimaOfertaPor === eu) throw conflito('A oferta actual é sua. Aguarde a resposta da outra parte.');
      const r = await bd.proposta.updateMany({ where: { id: propostaId, estado: 'ABERTA', ultimaOfertaPor: outra, cache: p.cache }, data: { cache: a.valor, ultimaOfertaPor: eu } });
      if (r.count === 0) throw conflito('A proposta mudou entretanto. Actualize a página.');
      await bd.mensagemProposta.create({ data: { propostaId, autor: eu, texto: a.texto ?? 'Contraproposta.', valor: a.valor } });
      resumo = `Propôs ${formatarKz(a.valor)}.${a.texto ? ` «${a.texto}»` : ''}`;
      break;
    }
    case 'RECUSAR': {
      if (p.estado === 'PAGA') throw conflito('O cachê já foi pago. Contacte a Billet.');
      await bd.proposta.update({ where: { id: propostaId }, data: { estado: 'RECUSADA' } });
      await bd.pagamentoPublicidade.updateMany({ where: { propostaId, estado: 'PENDENTE' }, data: { estado: 'CANCELADO' } });
      await bd.mensagemProposta.create({ data: { propostaId, autor: eu, texto: a.texto ?? 'Recusou a proposta.' } });
      resumo = `Recusou a proposta.${a.texto ? ` «${a.texto}»` : ''}`;
      break;
    }
    case 'CANCELAR': {
      if (eu !== 'PUBLICITADOR') throw conflito('Só quem fez a proposta a pode cancelar.');
      if (p.estado === 'PAGA') throw conflito('O cachê já foi pago. Contacte a Billet.');
      await bd.proposta.update({ where: { id: propostaId }, data: { estado: 'CANCELADA' } });
      await bd.pagamentoPublicidade.updateMany({ where: { propostaId, estado: 'PENDENTE' }, data: { estado: 'CANCELADO' } });
      resumo = 'O publicitador cancelou a proposta.';
      break;
    }
  }

  const alvo = eu === 'PUBLICITADOR' ? p.influenciador.utilizador : await bd.utilizador.findUniqueOrThrow({ where: { id: p.campanha.donoId } });
  await enviarEmail(alvo.email, () => modelos.aviso({
    nome: alvo.nome, assunto: `Proposta «${p.campanha.titulo}»: novidade`, titulo: 'A negociação teve um avanço',
    linhas: [`Evento: ${p.campanha.titulo}.`, `${eu === 'PUBLICITADOR' ? 'O publicitador' : p.influenciador.nomeArtistico}: ${resumo}`],
    accao: { rotulo: 'Abrir a negociação', caminho: eu === 'PUBLICITADOR' ? '/publicitar/influenciador' : `/publicitar/campanhas/${p.campanhaId}` },
  }));
  const actual = await bd.proposta.findUniqueOrThrow({ where: { id: propostaId }, include: incluirProposta });
  return paraProposta(actual, eu);
}

/** Propostas recebidas pelo influenciador (só de campanhas já pagas). */
export async function listarPropostasInfluenciador(utilizadorId: string): Promise<PropostaVista[]> {
  const l = await bd.proposta.findMany({
    where: { influenciador: { utilizadorId }, campanha: { estado: { in: ['EM_ANALISE', 'ACTIVA'] } } },
    include: incluirProposta, orderBy: { actualizadoEm: 'desc' }, take: 100,
  });
  return l.map((p) => paraProposta(p, 'INFLUENCIADOR'));
}

// ---------- anúncios públicos ----------
const activa = (): Prisma.CampanhaWhereInput => ({ estado: 'ACTIVA', activaAte: { gt: new Date() }, dataFim: { gte: hoje() } });

export async function listarAnuncios(opcoes: { limite?: number; soPaginaInicial?: boolean } = {}): Promise<Anuncio[]> {
  const l = await bd.campanha.findMany({
    where: { ...activa(), ...(opcoes.soPaginaInicial && { pacote: 'PREMIUM' }) },
    include: { categoria: true }, orderBy: [{ activaDe: 'desc' }], take: opcoes.limite ?? 60,
  });
  // Pacotes superiores primeiro; dentro de cada um, os mais recentes.
  const peso = { PREMIUM: 0, SITE_REDES: 1, SITE: 2 } as const;
  return l.sort((a, b) => peso[a.pacote] - peso[b.pacote]).map(paraAnuncio);
}

export async function obterAnuncio(id: string): Promise<Anuncio | null> {
  const c = await bd.campanha.findFirst({ where: { id, ...activa() }, include: { categoria: true } });
  return c ? paraAnuncio(c) : null;
}

// ---------- administração ----------
export interface CampanhaAdmin extends CampanhaGestao { dono: { nome: string; email: string }; contacto: string; emailOrganizador: string }

export const paginasCampanhas = async (estado?: EstadoCampanha) => totalPaginas(await bd.campanha.count({ where: estado ? { estado } : { estado: { not: 'AGUARDA_PAGAMENTO' } } }));

export async function listarCampanhasAdmin(estado?: EstadoCampanha, pagina = 1): Promise<CampanhaAdmin[]> {
  const l = await bd.campanha.findMany({ where: estado ? { estado } : { estado: { not: 'AGUARDA_PAGAMENTO' } }, include: { ...incluirCampanha, dono: true }, orderBy: { criadoEm: 'desc' }, skip: (pagina - 1) * POR_PAGINA_ADMIN, take: POR_PAGINA_ADMIN });
  return l.map((c) => ({ ...paraGestao(c), dono: { nome: c.dono.nome, email: c.dono.email }, contacto: c.contactoOrganizador, emailOrganizador: c.emailOrganizador }));
}

export async function decidirCampanha(id: string, decisao: 'ACTIVA' | 'RECUSADA', motivo?: string) {
  const c = await bd.campanha.findUnique({ where: { id }, include: { dono: true } });
  if (!c) throw naoEncontrado('Campanha não encontrada.');
  // Um anúncio já no ar também pode ser retirado.
  const retirar = decisao === 'RECUSADA' && c.estado === 'ACTIVA';
  if (c.estado !== 'EM_ANALISE' && !retirar) throw conflito('Só campanhas em análise podem ser decididas.');
  if (decisao === 'ACTIVA' && c.dataFim < hoje()) throw conflito('O evento já terminou. Recuse a campanha para devolver o valor.');
  const agora = new Date();
  const r = await bd.campanha.updateMany({
    where: { id, estado: c.estado },
    data: decisao === 'ACTIVA'
      ? { estado: 'ACTIVA', activaDe: agora, activaAte: new Date(agora.getTime() + obterPacote(c.pacote).dias * MS_DIA), motivoRecusa: null }
      : { estado: 'RECUSADA', motivoRecusa: motivo ?? null },
  });
  if (r.count === 0) throw conflito('A campanha já foi decidida.');
  const ok = decisao === 'ACTIVA';
  if (!ok) await anularCampanha(id);
  await enviarEmail(c.dono.email, () => modelos.aviso({
    nome: c.dono.nome, assunto: ok ? `Campanha aprovada: ${c.titulo}` : retirar ? `Campanha retirada: ${c.titulo}` : `Campanha não aprovada: ${c.titulo}`,
    titulo: ok ? 'A sua campanha está no ar' : retirar ? 'A sua campanha foi retirada' : 'A sua campanha não foi aprovada',
    linhas: ok
      ? [`«${c.titulo}» já aparece em «Eventos publicitados» durante ${obterPacote(c.pacote).dias} dias.`]
      : [`Não foi possível publicitar «${c.titulo}».`, `Motivo: ${motivo ?? 'não indicado'}.`, 'O valor pago será devolvido pela nossa equipa.'],
    accao: { rotulo: 'Ver a campanha', caminho: `/publicitar/campanhas/${c.id}` },
  }));
}

/** Campanha recusada: tudo o que foi pago fica a reembolsar e as propostas deixam de contar para repasses. */
async function anularCampanha(campanhaId: string) {
  const pagas = await bd.proposta.findMany({
    where: { campanhaId, estado: 'PAGA', repassadoEm: null }, include: { campanha: true, influenciador: { include: { utilizador: true } } },
  });
  await bd.$transaction([
    bd.pagamentoPublicidade.updateMany({ where: { campanhaId, estado: 'CONFIRMADO', reembolsoPedidoEm: null, OR: [{ propostaId: null }, { proposta: { repassadoEm: null } }] }, data: { reembolsoPedidoEm: new Date() } }),
    bd.pagamentoPublicidade.updateMany({ where: { campanhaId, estado: 'PENDENTE' }, data: { estado: 'CANCELADO' } }),
    bd.proposta.updateMany({ where: { campanhaId, repassadoEm: null, estado: { in: ['ABERTA', 'ACEITE', 'PAGA'] } }, data: { estado: 'CANCELADA' } }),
  ]);
  for (const p of pagas) {
    const u = p.influenciador.utilizador;
    await enviarEmail(u.email, () => modelos.aviso({
      nome: u.nome, assunto: `Campanha cancelada: ${p.campanha.titulo}`, titulo: 'A campanha não vai avançar',
      linhas: [`A campanha «${p.campanha.titulo}» não vai avançar. Não faça a divulgação: o cachê será devolvido ao publicitador.`],
    }));
  }
}

export async function registarPublicacaoRedes(id: string) {
  const c = await bd.campanha.findUnique({ where: { id } });
  if (!c) throw naoEncontrado('Campanha não encontrada.');
  if (c.estado !== 'ACTIVA') throw conflito('Só campanhas activas têm publicações nas redes.');
  const limite = obterPacote(c.pacote).publicacoesRedes;
  if (c.redesPublicadas >= limite) throw conflito(limite === 0 ? 'Este pacote não inclui redes sociais.' : 'Todas as publicações do pacote já foram feitas.');
  await bd.campanha.update({ where: { id }, data: { redesPublicadas: { increment: 1 } } });
}

export interface RepasseAdmin { propostaId: string; campanha: string; influenciador: string; contacto?: string; cache: number; comissao: number; aRepassar: number; repassadoEm?: string; publicacaoUrl?: string }

/** Cachês pagos: quanto a Billet deve repassar a cada influenciador (cachê menos comissão). */
export async function listarRepasses(): Promise<RepasseAdmin[]> {
  const l = await bd.proposta.findMany({ where: { estado: 'PAGA' }, include: { campanha: true, influenciador: { include: { utilizador: true } } }, orderBy: [{ repassadoEm: { sort: 'asc', nulls: 'first' } }, { actualizadoEm: 'desc' }], take: 200 });
  return l.map((p) => {
    const { comissao, influenciador } = repartirCache(p.cache, p.comissaoPercentagem);
    return { propostaId: p.id, campanha: p.campanha.titulo, influenciador: p.influenciador.nomeArtistico, contacto: p.influenciador.utilizador.contacto ?? undefined, cache: p.cache, comissao, aRepassar: influenciador, repassadoEm: p.repassadoEm?.toISOString(), publicacaoUrl: p.publicacaoUrl ?? undefined };
  });
}

export async function marcarRepasse(propostaId: string) {
  const p = await bd.proposta.findUnique({ where: { id: propostaId }, include: { influenciador: { include: { utilizador: true } }, campanha: true } });
  if (!p) throw naoEncontrado('Proposta não encontrada.');
  if (p.estado !== 'PAGA') throw conflito('Só cachês pagos podem ser repassados.');
  if (p.campanha.estado !== 'ACTIVA') throw conflito('Aprove a campanha antes de repassar o cachê.');
  if (!p.publicacaoUrl) throw conflito('O influenciador ainda não indicou a publicação.');
  const r = await bd.proposta.updateMany({ where: { id: propostaId, repassadoEm: null }, data: { repassadoEm: new Date() } });
  if (r.count === 0) throw conflito('Este repasse já foi registado.');
  const { influenciador } = repartirCache(p.cache, p.comissaoPercentagem);
  await enviarEmail(p.influenciador.utilizador.email, () => modelos.aviso({
    nome: p.influenciador.utilizador.nome, assunto: `Pagamento enviado: ${p.campanha.titulo}`, titulo: 'O seu cachê foi repassado',
    linhas: [`Enviámos ${formatarKz(influenciador)} referentes a «${p.campanha.titulo}» (cachê de ${formatarKz(p.cache)} menos ${p.comissaoPercentagem}% de comissão da Billet).`],
  }));
}

/** O influenciador não cumpriu: anula a proposta paga e deixa o cachê a reembolsar ao publicitador. */
export async function cancelarCachePago(propostaId: string, motivo: string) {
  const p = await bd.proposta.findUnique({ where: { id: propostaId }, include: { influenciador: { include: { utilizador: true } }, campanha: { include: { dono: true } } } });
  if (!p) throw naoEncontrado('Proposta não encontrada.');
  await bd.$transaction(async (tx) => {
    const r = await tx.proposta.updateMany({ where: { id: propostaId, estado: 'PAGA', repassadoEm: null }, data: { estado: 'CANCELADA' } });
    if (r.count === 0) throw conflito('Só pode cancelar um cachê pago e ainda não repassado.');
    await tx.pagamentoPublicidade.updateMany({ where: { propostaId, estado: 'CONFIRMADO', reembolsoPedidoEm: null }, data: { reembolsoPedidoEm: new Date() } });
  });
  for (const u of [p.campanha.dono, p.influenciador.utilizador]) {
    await enviarEmail(u.email, () => modelos.aviso({
      nome: u.nome, assunto: `Cachê cancelado: ${p.campanha.titulo}`, titulo: 'O cachê foi cancelado',
      linhas: [`O cachê de ${formatarKz(p.cache)} da campanha «${p.campanha.titulo}» foi cancelado.`, `Motivo: ${motivo}.`, 'O valor será devolvido ao publicitador.'],
    }));
  }
}
