import { exigirIbanCerto } from '../validacao/iban';
import 'server-only';
import type { Idioma } from '@/i18n/config';
import { traduzir } from '@/i18n/traduzir';
import type { Prisma } from '@prisma/client';
import type { Evento, EventoResumo, Formato, Pagina } from '@/tipos';
import { normalizar } from '@/utilitarios/formatar';
import { bd } from '../bd';
import { limitar } from '../limitador';
import { conflito, naoEncontrado, ErroAplicacao } from '../erros';
import { enviarEmail, modelos } from '../email';
import { apagarFicheiros, guardarFicheiros } from '../armazenamento';
import { validarVideosCarregados } from '../armazenamento/directo';
import type { DadosEvento } from '../validacao/esquemas';
import { invalidarCatalogo, invalidarEvento } from '../cache/invalidar';
import { gerarCodigoIngresso } from './ingressos';
import { ordenarSessoes, resumirFormato, resumirSessoes } from '@/utilitarios/sessoes';
import { agoraEmLuanda, dataRelatorio, nomeSeguro } from '../relatorios/formato';
import type { DadosRelatorio } from '../relatorios/tipos';

const MAX_OFERTAS_POR_HORA = 20;
const MAX_OFERTAS_POR_DIA = 200;

export const incluirEvento = {
  categoria: true,
  tiposIngresso: { orderBy: { preco: 'asc' } },
  sessoes: { orderBy: [{ data: 'asc' }, { horaInicio: 'asc' }], include: { categoria: true } },
} satisfies Prisma.EventoInclude;
const incluir = incluirEvento;
type EventoBD = Prisma.EventoGetPayload<{ include: typeof incluirEvento }>;

export const FORMATO_PARA_BD = { Presencial: 'PRESENCIAL', Online: 'ONLINE', 'Híbrido': 'HIBRIDO' } as const;
export const FORMATO_PARA_UI: Record<string, Formato> = { PRESENCIAL: 'Presencial', ONLINE: 'Online', HIBRIDO: 'Híbrido' };
export const GRADIENTES = [
  'linear-gradient(160deg,#1e88e5,#0d47a1)', 'linear-gradient(160deg,#ef8a4b,#4a5a8a)', 'linear-gradient(160deg,#4caf50,#1b5e20)',
  'linear-gradient(160deg,#00695c,#004d40)', 'linear-gradient(160deg,#ffb300,#e65100)', 'linear-gradient(160deg,#8e1b1b,#3b0a0a)',
  'linear-gradient(160deg,#283593,#1a237e)', 'linear-gradient(160deg,#6a1b9a,#311b92)',
];

export const dia = (d: Date) => d.toISOString().slice(0, 10);

/** Terminado quando a última sessão já acabou, em hora de Luanda. Sem sessões, vale o último dia do evento. */
export function eventoTerminado(sessoes: { data: Date; horaFim: string }[], ultimoDia: Date): boolean {
  const agora = agoraEmLuanda();
  const momento = `${agora.isoData} ${agora.hora.slice(0, 5)}`;
  if (sessoes.length === 0) return dia(ultimoDia) < agora.isoData;
  return sessoes.every((s) => `${dia(s.data)} ${s.horaFim}` <= momento);
}
export const data = (iso: string) => new Date(`${iso}T00:00:00Z`);

export function paraEvento(e: EventoBD): Evento {
  return {
    id: e.slug, titulo: e.titulo, local: e.local, categoria: e.categoria.slug, categoriaNome: e.categoria.nome, formato: FORMATO_PARA_UI[e.formato],
    dataInicio: dia(e.dataInicio), dataFim: e.dataFim ? dia(e.dataFim) : undefined, horario: e.horario,
    sessoes: e.sessoes.map((s) => ({
      data: dia(s.data), horaInicio: s.horaInicio, horaFim: s.horaFim, local: s.local,
      formato: FORMATO_PARA_UI[s.formato], categoria: s.categoria.slug, categoriaNome: s.categoria.nome,
    })),
    descricao: e.descricao,
    organizador: { nome: e.nomeOrganizador, email: e.emailOrganizador, contacto: e.contactoOrganizador },
    palavrasChave: e.palavrasChave, gradiente: e.gradiente, imagem: e.imagemPrincipal ?? undefined,
    estado: e.estado, motivoRecusa: e.motivoRecusa ?? undefined, vendasEncerradas: e.vendasEncerradas,
    terminado: eventoTerminado(e.sessoes, e.dataFim ?? e.dataInicio),
    ingressos: e.tiposIngresso.map((t) => ({
      id: t.id, nome: t.nome, descricao: t.descricao ?? undefined, limiteCompra: t.limiteCompra, preco: t.preco, lugares: t.lugares, vendidos: t.vendidos, oferecidos: t.oferecidos,
      disponiveis: Math.max(t.lugares - t.vendidos - t.oferecidos - t.reservados, 0),
    })),
  };
}

// ---------- consulta pública ----------

export interface FiltroResumos {
  categoria?: string; termo?: string; pagina?: number; porPagina?: number;
  /** Só eventos marcados como destaque. */
  destaque?: boolean;
  /** Mantido por compatibilidade: as listas públicas mostram sempre só eventos por terminar. */
  futuros?: boolean;
}

/** Meia-noite (UTC) do dia de hoje em Luanda: as datas dos eventos são guardadas só com o dia. */
const hoje = () => data(agoraEmLuanda().isoData);

/** Eventos cujo último dia ainda não passou. */
const porTerminar = (): Prisma.EventoWhereInput => ({ OR: [{ dataFim: { gte: hoje() } }, { dataFim: null, dataInicio: { gte: hoje() } }] });

const selecionarResumo = {
  slug: true, titulo: true, local: true, dataInicio: true, dataFim: true, horario: true, gradiente: true, imagemPrincipal: true,
} satisfies Prisma.EventoSelect;

const paraResumo = (e: Prisma.EventoGetPayload<{ select: typeof selecionarResumo }>): EventoResumo => ({
  id: e.slug, titulo: e.titulo, local: e.local, dataInicio: dia(e.dataInicio), dataFim: e.dataFim ? dia(e.dataFim) : undefined,
  horario: e.horario, gradiente: e.gradiente, imagem: e.imagemPrincipal ?? undefined,
});

/** Lista paginada para cartões: lê só 8 colunas (sem descrição nem tipos de ingresso) e ordena por data. */
export async function listarResumos(f: FiltroResumos = {}): Promise<Pagina<EventoResumo>> {
  const porPagina = Math.min(Math.max(f.porPagina ?? 24, 1), 60);
  const termo = normalizar(f.termo ?? '');
  const where: Prisma.EventoWhereInput = {
    estado: 'PUBLICADO',
    // Um evento aparece na categoria de qualquer uma das suas sessões.
    ...(f.categoria && { sessoes: { some: { categoria: { slug: f.categoria } } } }),
    ...(termo && { textoPesquisa: { contains: termo } }),
    ...(f.destaque && { destaque: true }),
    ...porTerminar(),
  };
  const consultar = (pagina: number) => bd.evento.findMany({
    where, select: selecionarResumo, orderBy: [{ dataInicio: 'asc' }, { id: 'asc' }], skip: (pagina - 1) * porPagina, take: porPagina,
  });

  const pedida = Math.max(f.pagina ?? 1, 1);
  const [total, itens] = await Promise.all([bd.evento.count({ where }), consultar(pedida)]);
  const paginas = Math.max(Math.ceil(total / porPagina), 1);
  const pagina = Math.min(pedida, paginas);
  const lista = pagina === pedida ? itens : await consultar(pagina);
  return { itens: lista.map(paraResumo), total, pagina, porPagina, paginas };
}

/** Resumos dos eventos publicados com estes identificadores (usado pela página de favoritos, que guarda os ids no navegador). */
export async function listarResumosPorIds(ids: string[]): Promise<EventoResumo[]> {
  const unicos = [...new Set(ids)].slice(0, 60);
  if (unicos.length === 0) return [];
  const eventos = await bd.evento.findMany({
    where: { slug: { in: unicos }, estado: 'PUBLICADO' }, select: selecionarResumo, orderBy: [{ dataInicio: 'asc' }, { id: 'asc' }],
  });
  return eventos.map(paraResumo);
}

export async function listarDestaques(limite = 6): Promise<EventoResumo[]> {
  const eventos = await bd.evento.findMany({
    where: { estado: 'PUBLICADO', destaque: true, ...porTerminar() }, select: selecionarResumo, orderBy: [{ dataInicio: 'asc' }, { id: 'asc' }], take: limite,
  });
  return eventos.map(paraResumo);
}

export async function obterEventoPublicado(slug: string): Promise<Evento | null> {
  const e = await bd.evento.findFirst({ where: { slug, estado: 'PUBLICADO' }, include: incluir });
  return e ? paraEvento(e) : null;
}

// ---------- gestão (organizador) ----------

export async function listarEventosGeridos(utilizadorId: string): Promise<Evento[]> {
  const eventos = await bd.evento.findMany({ where: { donoId: utilizadorId }, include: incluir, orderBy: { criadoEm: 'desc' } });
  return eventos.map(paraEvento);
}

async function obterGeridoBD(slug: string, utilizadorId: string, admin = false) {
  const e = await bd.evento.findUnique({ where: { slug }, include: incluir });
  // Mesma resposta para "não existe" e "não é seu": não revela eventos de terceiros.
  if (!e || (e.donoId !== utilizadorId && !admin)) throw naoEncontrado('Evento não encontrado.');
  return e;
}

export async function obterEventoGerido(slug: string, utilizadorId: string, admin = false): Promise<Evento> {
  return paraEvento(await obterGeridoBD(slug, utilizadorId, admin));
}

function criarSlug(titulo: string) {
  const base = normalizar(titulo).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'evento';
  return `${base}-${Math.random().toString(36).slice(2, 7)}`;
}

export async function criarEvento(
  donoId: string, d: DadosEvento, principal: File | null, galeria: File[],
): Promise<Evento> {
  // Cada sessão tem a sua categoria: confirma que todas existem.
  const slugs = [...new Set(d.sessoes.map((s) => s.categoria))];
  const categorias = await bd.categoria.findMany({ where: { slug: { in: slugs } } });
  const idDe = new Map(categorias.map((c) => [c.slug, c.id]));
  if (slugs.some((s) => !idDe.has(s))) throw new ErroAplicacao('Categoria inválida numa das sessões.', 422, { sessoes: 'Categoria inválida numa das sessões.' });
  exigirIbanCerto(d.iban);
  if (!principal) throw new ErroAplicacao('Adicione a imagem principal.', 422, { imagem: 'Adicione a imagem principal.' });
  const fotos = galeria.filter((f) => f.type.startsWith('image/'));
  const videos = galeria.filter((f) => f.type.startsWith('video/'));
  if (fotos.length > 5 || videos.length + d.videos.length > 2) throw new ErroAplicacao('A galeria aceita no máximo 5 fotos e 2 vídeos.', 422);

  if (!principal.type.startsWith('image/')) throw new ErroAplicacao('A imagem principal tem de ser uma imagem.', 422, { imagem: 'A imagem principal tem de ser uma imagem.' });

  await validarVideosCarregados(d.videos, donoId);

  // Envio em paralelo (tudo ou nada). Se a gravação na base de dados falhar, os ficheiros enviados são apagados.
  const [imagemPrincipal, ...urlsGaleria] = await guardarFicheiros([principal, ...fotos, ...videos]);
  const palavrasChave = d.palavrasChave.split(',').map((p) => p.trim()).filter(Boolean).slice(0, 15);
  const slug = criarSlug(d.nome);
  const sessoes = ordenarSessoes(d.sessoes);
  const resumo = resumirSessoes(sessoes);
  const formatoResumo = resumirFormato(sessoes.map((s) => s.formato));

  let criado: EventoBD;
  try {
    criado = await bd.evento.create({
      data: {
        slug, titulo: d.nome, local: resumo.local, formato: FORMATO_PARA_BD[formatoResumo],
        dataInicio: data(resumo.dataInicio), dataFim: resumo.dataFim ? data(resumo.dataFim) : null,
        horario: resumo.horario, descricao: d.descricao, palavrasChave,
        textoPesquisa: normalizar([d.nome, ...sessoes.map((s) => s.local), d.organizador, ...palavrasChave].join(' ')),
        sessoes: {
          create: sessoes.map((s, ordem) => ({
            data: data(s.data), horaInicio: s.horaInicio, horaFim: s.horaFim, local: s.local,
            formato: FORMATO_PARA_BD[s.formato], categoriaId: idDe.get(s.categoria)!, ordem,
          })),
        },
        gradiente: GRADIENTES[Math.floor(Math.random() * GRADIENTES.length)],
        imagemPrincipal, galeria: [...urlsGaleria, ...d.videos],
        nomeOrganizador: d.organizador, emailOrganizador: d.email, contactoOrganizador: d.contacto, iban: d.iban, ligacaoAcesso: d.ligacaoAcesso ?? null,
        categoriaId: idDe.get(sessoes[0].categoria)!, donoId,
        tiposIngresso: { create: d.ingressos.map((t) => ({ nome: t.nome, descricao: t.descricao ?? null, preco: t.preco, lugares: t.lugares, limiteCompra: t.limiteCompra })) },
      },
      include: incluir,
    });
  } catch (erro) {
    await apagarFicheiros([imagemPrincipal, ...urlsGaleria, ...d.videos]);
    throw erro;
  }
  const dono = await bd.utilizador.findUnique({ where: { id: donoId } });
  if (dono) await enviarEmail(dono.email, () => modelos.eventoSubmetido({ nome: dono.nome, evento: criado.titulo }));
  return paraEvento(criado);
}

export async function alterarVendas(slug: string, utilizadorId: string, encerradas: boolean, admin = false) {
  const e = await obterGeridoBD(slug, utilizadorId, admin);
  if (e.estado !== 'PUBLICADO') throw conflito('Só pode alterar as vendas de eventos publicados.');
  await bd.evento.update({ where: { id: e.id }, data: { vendasEncerradas: encerradas } });
  invalidarCatalogo(slug);
}

/** Oferece ingressos (cortesias). Retira lugares do stock sem gerar receita. */
export async function oferecerIngressos(
  slug: string, utilizadorId: string, oferta: { tipoId: string; quantidade: number; email: string }, admin = false,
) {
  const e = await obterGeridoBD(slug, utilizadorId, admin);
  if (e.estado !== 'PUBLICADO') throw conflito('Só pode oferecer ingressos de eventos publicados.');
  if (eventoTerminado(e.sessoes, e.dataFim ?? e.dataInicio)) throw conflito('O evento já terminou.');
  const tipo = e.tiposIngresso.find((t) => t.id === oferta.tipoId);
  if (!tipo) throw naoEncontrado('Tipo de ingresso não encontrado.');
  const encontrado = await bd.utilizador.findUnique({ where: { email: oferta.email } });
  // Contas por confirmar não recebem directamente: os ingressos ficam associados ao email e passam para a conta quando este for confirmado.
  const destinatario = encontrado?.emailVerificadoEm ? encontrado : null;

  await limitar(`ofertas:${utilizadorId}`, MAX_OFERTAS_POR_HORA, 3_600_000);

  await bd.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${utilizadorId}))`;
    const hoje24h = await tx.ingresso.count({ where: { oferecidoPorId: utilizadorId, criadoEm: { gte: new Date(Date.now() - 86_400_000) } } });
    if (hoje24h + oferta.quantidade > MAX_OFERTAS_POR_DIA) {
      throw conflito(`Só pode oferecer ${MAX_OFERTAS_POR_DIA} ingressos em cada 24 horas.`);
    }
    const n = await tx.$executeRaw`UPDATE "TipoIngresso" SET "oferecidos" = "oferecidos" + ${oferta.quantidade}
      WHERE "id" = ${tipo.id} AND "lugares" - "vendidos" - "oferecidos" - "reservados" >= ${oferta.quantidade}`;
    if (n === 0) throw conflito(`Só existem ${tipo.lugares - tipo.vendidos - tipo.oferecidos - tipo.reservados} lugares disponíveis neste tipo.`);
    await tx.ingresso.createMany({
      data: Array.from({ length: oferta.quantidade }, () => ({
        codigo: gerarCodigoIngresso(), eventoId: e.id, tipoIngressoId: tipo.id, origem: 'OFERTA' as const, oferecidoPorId: utilizadorId,
        utilizadorId: destinatario?.id ?? null, emailDestinatario: destinatario ? null : oferta.email,
      })),
    });
  });
  invalidarEvento(slug);
  await enviarEmail(oferta.email, () => modelos.ofertaIngressos({
    nome: destinatario?.nome, evento: e.titulo, organizador: e.nomeOrganizador, tipo: tipo.nome,
    quantidade: oferta.quantidade, temConta: !!destinatario,
  }));
}

/** Dinheiro realmente recebido por tipo de ingresso: preço pago na altura, sem os ingressos devolvidos. */
async function vendasPagas(eventoId: string) {
  const itens = await bd.itemPedido.findMany({
    where: { tipoIngresso: { eventoId }, pedido: { estado: 'PAGO' } },
    select: { tipoIngressoId: true, quantidade: true, devolvidos: true, precoUnitario: true, pedido: { select: { pagamentos: { where: { estado: 'CONFIRMADO' }, select: { metodo: true }, take: 1 } } } },
  });
  const porTipo = new Map<string, number>();
  let referencia = 0, multicaixaExpress = 0;
  for (const i of itens) {
    const valor = (i.quantidade - i.devolvidos) * i.precoUnitario;
    porTipo.set(i.tipoIngressoId, (porTipo.get(i.tipoIngressoId) ?? 0) + valor);
    const metodo = i.pedido.pagamentos[0]?.metodo;
    if (metodo === 'REFERENCIA') referencia += valor;
    else if (metodo === 'MULTICAIXA_EXPRESS') multicaixaExpress += valor;
  }
  return { porTipo, referencia, multicaixaExpress };
}

/** Reúne os números do relatório de vendas de um evento (usados pelo PDF, Excel e CSV). */
export async function dadosRelatorio(slug: string, utilizadorId: string, admin = false): Promise<DadosRelatorio> {
  const e = await obterGeridoBD(slug, utilizadorId, admin);
  const { porTipo, referencia, multicaixaExpress } = await vendasPagas(e.id);
  const oferta = e.tiposIngresso.reduce((s, t) => s + t.oferecidos * t.preco, 0);
  const tipos = e.tiposIngresso.map((t) => {
    const ingressos = t.vendidos + t.oferecidos;
    // Os convites contam como ingressos, mas não como dinheiro.
    return { nome: t.nome, preco: t.preco, ingressos, pessoas: ingressos, total: porTipo.get(t.id) ?? 0 };
  });
  const sessoes = e.sessoes.map((s) => ({
    data: dia(s.data), horaInicio: s.horaInicio, horaFim: s.horaFim, local: s.local,
    formato: FORMATO_PARA_UI[s.formato], categoria: s.categoria.nome,
  }));
  const ultima = sessoes[sessoes.length - 1];
  const agora = agoraEmLuanda();
  return {
    evento: e.titulo, organizacao: e.nomeOrganizador, sessoes,
    periodoVenda: {
      de: `${dataRelatorio(dia(e.criadoEm))}  00:00:00`,
      ate: ultima ? `${dataRelatorio(ultima.data)}  ${ultima.horaFim}:00` : `${dataRelatorio(agora.isoData)}  ${agora.hora}`,
    },
    tipos,
    totais: { ingressos: tipos.reduce((s, t) => s + t.ingressos, 0), pessoas: tipos.reduce((s, t) => s + t.pessoas, 0), total: tipos.reduce((s, t) => s + t.total, 0) },
    pagamentos: { referencia, multicaixaExpress, oferta, efectivo: referencia + multicaixaExpress },
    geradoEm: { data: agora.data, hora: agora.hora },
  };
}

export const nomeFicheiroRelatorio = (d: DadosRelatorio, extensao: string) => `relatorio-${nomeSeguro(d.evento)}.${extensao}`;

export async function gerarRelatorioCsv(slug: string, utilizadorId: string, idioma: Idioma = 'pt-AO', admin = false): Promise<{ nome: string; csv: string }> {
  const t = (s: string) => traduzir(idioma, s);
  const e = await obterGeridoBD(slug, utilizadorId, admin);
  const { porTipo } = await vendasPagas(e.id);
  const linhas: (string | number)[][] = [
    [t('Evento'), e.titulo], [t('Organizador'), e.nomeOrganizador], [],
    [t('Sessão'), t('Data'), t('Início'), t('Fim'), t('Local'), t('Categoria'), t('Formato')],
    ...e.sessoes.map((s, i) => [i + 1, dia(s.data), s.horaInicio, s.horaFim, t(s.local), t(s.categoria.nome), t(FORMATO_PARA_UI[s.formato])]), [],
    [t('Tipo'), t('Descrição'), t('Preço (Kz)'), t('Lugares'), t('Vendidos'), t('Oferecidos'), t('Disponíveis'), t('Total vendido (Kz)')],
    ...e.tiposIngresso.map((t) => [t.nome, t.descricao ?? '', t.preco, t.lugares, t.vendidos, t.oferecidos,
      Math.max(t.lugares - t.vendidos - t.oferecidos - t.reservados, 0), porTipo.get(t.id) ?? 0]),
    [],
    [t('Total vendido (Kz)'), [...porTipo.values()].reduce((s, v) => s + v, 0)],
    [t('Previsão de venda (Kz)'), e.tiposIngresso.reduce((s, t) => s + t.preco * t.lugares, 0)],
  ];
  // Um texto começado por =, +, - ou @ seria lido como fórmula pelo Excel.
  const celula = (v: string | number) => `"${(typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? `'${v}` : String(v)).replace(/"/g, '""')}"`;
  return { nome: `relatorio-${e.slug}.csv`, csv: '\uFEFF' + linhas.map((l) => l.map(celula).join(';')).join('\r\n') };
}
