import 'server-only';
import { POR_PAGINA_ADMIN, totalPaginas } from '@/utilitarios/paginacao';
import type { Espaco as EspacoBD, Prisma } from '@prisma/client';
import type { ContactoEspaco, Espaco, EstadoEspaco } from '@/tipos';
import { MAX_IMAGENS_ESPACO } from '@/utilitarios/espacos';
import { normalizar } from '@/utilitarios/formatar';
import { bd } from '../bd';
import { ErroAplicacao, conflito, naoEncontrado } from '../erros';
import { apagarFicheiros, guardarFicheiros } from '../armazenamento';
import { enviarEmail, modelos } from '../email';
import { limitar } from '../limitador';
import type { DadosEspaco } from '../validacao/esquemas';

export const paraEspaco = (e: EspacoBD): Espaco => ({
  id: e.id, nome: e.nome, tipo: e.tipo, descricao: e.descricao, provincia: e.provincia, cidade: e.cidade, endereco: e.endereco,
  capacidade: e.capacidade, preco: e.preco ?? undefined, comodidades: e.comodidades, imagens: e.imagens,
  estado: e.estado, motivoRecusa: e.motivoRecusa ?? undefined,
});

const textoPesquisa = (d: { nome: string; tipo: string; provincia: string; cidade: string; endereco: string }) =>
  normalizar([d.nome, d.tipo, d.provincia, d.cidade, d.endereco].join(' '));

function validarImagens(ficheiros: File[], mantidas: number) {
  if (ficheiros.some((f) => !f.type.startsWith('image/'))) throw new ErroAplicacao('Só são aceites imagens.', 422, { imagens: 'Só são aceites imagens.' });
  const total = ficheiros.length + mantidas;
  if (total < 1) throw new ErroAplicacao('Adicione pelo menos uma foto do espaço.', 422, { imagens: 'Adicione pelo menos uma foto do espaço.' });
  if (total > MAX_IMAGENS_ESPACO) throw new ErroAplicacao(`No máximo ${MAX_IMAGENS_ESPACO} fotos.`, 422, { imagens: `No máximo ${MAX_IMAGENS_ESPACO} fotos.` });
}

export async function criarEspaco(donoId: string, d: DadosEspaco, imagens: File[]): Promise<Espaco> {
  validarImagens(imagens, 0);
  const urls = await guardarFicheiros(imagens);
  try {
    const e = await bd.espaco.create({
      data: {
        donoId, nome: d.nome, tipo: d.tipo, descricao: d.descricao, provincia: d.provincia, cidade: d.cidade, endereco: d.endereco,
        capacidade: d.capacidade, preco: d.preco ?? null, comodidades: d.comodidades, imagens: urls, contacto: d.contacto, email: d.email,
        textoPesquisa: textoPesquisa(d),
      },
    });
    return paraEspaco(e);
  } catch (err) {
    await apagarFicheiros(urls);
    throw err;
  }
}

/** Edita um espaço do próprio dono. Um espaço recusado volta a análise; os restantes mantêm o estado. */
export async function actualizarEspaco(id: string, donoId: string, d: DadosEspaco, novas: File[]): Promise<Espaco> {
  const e = await bd.espaco.findFirst({ where: { id, donoId } });
  if (!e) throw naoEncontrado('Espaço não encontrado.');
  const mantidas = (d.imagensManter ?? e.imagens).filter((u) => e.imagens.includes(u));
  validarImagens(novas, mantidas.length);
  const urlsNovas = await guardarFicheiros(novas);
  try {
    const actual = await bd.espaco.update({
      where: { id },
      data: {
        nome: d.nome, tipo: d.tipo, descricao: d.descricao, provincia: d.provincia, cidade: d.cidade, endereco: d.endereco,
        capacidade: d.capacidade, preco: d.preco ?? null, comodidades: d.comodidades, imagens: [...mantidas, ...urlsNovas],
        contacto: d.contacto, email: d.email, textoPesquisa: textoPesquisa(d),
        // Nome, descrição ou fotografias novas num espaço publicado voltam a ser revistos.
        ...((e.estado === 'RECUSADO' || (e.estado === 'PUBLICADO' && (d.nome !== e.nome || d.descricao !== e.descricao || urlsNovas.length > 0 || mantidas.length !== e.imagens.length)))
          && { estado: 'PENDENTE' as const, motivoRecusa: null }),
      },
    });
    await apagarFicheiros(e.imagens.filter((u) => !mantidas.includes(u)));
    return paraEspaco(actual);
  } catch (err) {
    await apagarFicheiros(urlsNovas);
    throw err;
  }
}

export async function listarMeusEspacos(donoId: string): Promise<Espaco[]> {
  return (await bd.espaco.findMany({ where: { donoId }, orderBy: { criadoEm: 'desc' }, take: 100 })).map(paraEspaco);
}

export async function obterMeuEspaco(id: string, donoId: string): Promise<Espaco> {
  const e = await bd.espaco.findFirst({ where: { id, donoId } });
  if (!e) throw naoEncontrado('Espaço não encontrado.');
  return paraEspaco(e);
}

/** Arquivar tira o espaço do catálogo; reactivar devolve-o (publicado se já foi aprovado antes, senão em análise). */
export async function alterarEstadoMeuEspaco(id: string, donoId: string, accao: 'ARQUIVAR' | 'REACTIVAR') {
  const e = await bd.espaco.findFirst({ where: { id, donoId } });
  if (!e) throw naoEncontrado('Espaço não encontrado.');
  if (accao === 'ARQUIVAR') {
    if (e.estado === 'ARQUIVADO') throw conflito('Este espaço já está arquivado.');
    await bd.espaco.update({ where: { id }, data: { estado: 'ARQUIVADO', arquivadoDe: e.estado } });
    return;
  }
  if (e.estado !== 'ARQUIVADO') throw conflito('Só pode reactivar espaços arquivados.');
  await bd.espaco.update({ where: { id }, data: { estado: e.arquivadoDe === 'PUBLICADO' ? 'PUBLICADO' : 'PENDENTE', arquivadoDe: null } });
}

export interface FiltrosEspacos { q?: string; provincia?: string; tipo?: string; capacidadeMin?: number; precoMax?: number }

/** Catálogo público: só espaços publicados. */
export async function listarEspacos(f: FiltrosEspacos = {}): Promise<Espaco[]> {
  const termo = f.q ? normalizar(f.q) : '';
  const where: Prisma.EspacoWhereInput = {
    estado: 'PUBLICADO',
    ...(termo && { textoPesquisa: { contains: termo } }),
    ...(f.provincia && { provincia: f.provincia }),
    ...(f.tipo && { tipo: f.tipo }),
    ...(f.capacidadeMin && { capacidade: { gte: f.capacidadeMin } }),
    // «Preço máximo» inclui os espaços sob consulta? Não: só os que têm preço conhecido dentro do orçamento.
    ...(f.precoMax && { preco: { lte: f.precoMax } }),
  };
  return (await bd.espaco.findMany({ where, orderBy: { criadoEm: 'desc' }, take: 60 })).map(paraEspaco);
}

/** Um espaço publicado (público) ou, para o dono e administradores, em qualquer estado. */
export async function obterEspaco(id: string, quem?: { id: string; papel: string } | null): Promise<Espaco | null> {
  const e = await bd.espaco.findUnique({ where: { id } });
  if (!e) return null;
  if (e.estado === 'PUBLICADO' || (quem && (quem.papel === 'ADMIN' || quem.id === e.donoId))) return paraEspaco(e);
  return null;
}

export async function obterContactoEspaco(id: string): Promise<ContactoEspaco | null> {
  const e = await bd.espaco.findFirst({ where: { id, estado: 'PUBLICADO' }, include: { dono: { select: { nome: true } } } });
  return e ? { contacto: e.contacto, email: e.email, proprietario: e.dono.nome } : null;
}

/** Pedido de informação ao proprietário. O email sai com os dados de quem pergunta, para o proprietário responder directamente. */
export async function contactarEspaco(
  utilizador: { id: string; nome: string; email: string; contacto?: string }, id: string,
  d: { data?: string; pessoas?: number; mensagem: string },
) {
  await limitar(`espaco:${utilizador.id}`, 5, 3_600_000);
  const e = await bd.espaco.findFirst({ where: { id, estado: 'PUBLICADO' } });
  if (!e) throw naoEncontrado('Espaço não encontrado.');
  const linhas = [
    `${utilizador.nome} quer saber mais sobre «${e.nome}».`,
    ...(d.data ? [`Data pretendida: ${d.data}.`] : []),
    ...(d.pessoas ? [`Número de pessoas: ${d.pessoas}.`] : []),
    `Mensagem: ${d.mensagem}`,
    `Contacto: ${utilizador.email}${utilizador.contacto ? ` · ${utilizador.contacto}` : ''}.`,
    'Responda directamente a esta pessoa. A Billet não participa na negociação.',
  ];
  await enviarEmail(e.email, () => modelos.aviso({ nome: 'Proprietário', assunto: `Pedido de informação: ${e.nome}`, titulo: 'Recebeu um pedido de informação', linhas }));
}

// ---------- administração ----------
export interface EspacoAdmin extends Espaco { dono: { nome: string; email: string }; contacto: string; emailEspaco: string; criadoEm: string }

export const paginasEspacosAdmin = async (estado?: EstadoEspaco) => totalPaginas(await bd.espaco.count({ where: estado ? { estado } : {} }));

export async function listarEspacosAdmin(estado?: EstadoEspaco, pagina = 1): Promise<EspacoAdmin[]> {
  const l = await bd.espaco.findMany({ where: estado ? { estado } : {}, include: { dono: { select: { nome: true, email: true } } }, orderBy: { criadoEm: 'desc' }, skip: (pagina - 1) * POR_PAGINA_ADMIN, take: POR_PAGINA_ADMIN });
  return l.map((e) => ({ ...paraEspaco(e), dono: e.dono, contacto: e.contacto, emailEspaco: e.email, criadoEm: e.criadoEm.toISOString() }));
}

export async function decidirEspaco(id: string, decisao: 'PUBLICADO' | 'RECUSADO', motivo?: string) {
  const e = await bd.espaco.findUnique({ where: { id }, include: { dono: true } });
  if (!e) throw naoEncontrado('Espaço não encontrado.');
  if (e.estado === 'ARQUIVADO') throw conflito('Este espaço está arquivado pelo proprietário.');
  const r = await bd.espaco.updateMany({
    where: { id, estado: { in: ['PENDENTE', 'PUBLICADO', 'RECUSADO'] } },
    data: decisao === 'PUBLICADO' ? { estado: 'PUBLICADO', motivoRecusa: null } : { estado: 'RECUSADO', motivoRecusa: motivo ?? null },
  });
  if (r.count === 0) throw conflito('Não foi possível decidir este espaço.');
  const ok = decisao === 'PUBLICADO';
  await enviarEmail(e.dono.email, () => modelos.aviso({
    nome: e.dono.nome, assunto: ok ? `O seu espaço foi aprovado: ${e.nome}` : `O seu espaço não foi aprovado: ${e.nome}`,
    titulo: ok ? 'O seu espaço está na Billet' : 'O seu espaço não foi aprovado',
    linhas: ok ? [`«${e.nome}» já aparece em «Lugares para evento».`] : [`Não foi possível publicar «${e.nome}».`, `Motivo: ${motivo ?? 'não indicado'}.`, 'Corrija os dados e volte a submeter.'],
    accao: { rotulo: 'Ver os meus espaços', caminho: '/lugares/meus' },
  }));
}
