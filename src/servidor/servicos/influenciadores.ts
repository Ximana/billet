import 'server-only';
import { POR_PAGINA_ADMIN, totalPaginas } from '@/utilitarios/paginacao';
import type { Influenciador as InfluenciadorBD } from '@prisma/client';
import type { EstadoInfluenciador, InfluenciadorPerfil, InfluenciadorPublico } from '@/tipos';
import { limparPerfil } from '@/utilitarios/publicidade';
import { bd } from '../bd';
import { ErroAplicacao, conflito, naoEncontrado } from '../erros';
import { apagarFicheiros, guardarFicheiro } from '../armazenamento';
import { enviarEmail, modelos } from '../email';
import type { DadosInfluenciador } from '../validacao/esquemas';

export const paraInfluenciadorPublico = (i: InfluenciadorBD): InfluenciadorPublico => ({
  id: i.id, nomeArtistico: i.nomeArtistico, nicho: i.nicho, cidade: i.cidade, descricao: i.descricao, seguidores: i.seguidores,
  instagram: i.instagram ?? undefined, tiktok: i.tiktok ?? undefined, youtube: i.youtube ?? undefined, facebook: i.facebook ?? undefined,
  cacheBase: i.cacheBase, foto: i.foto ?? undefined,
});

const paraPerfil = (i: InfluenciadorBD): InfluenciadorPerfil => ({ ...paraInfluenciadorPublico(i), estado: i.estado, motivoRecusa: i.motivoRecusa ?? undefined });

/** Catálogo público: só influenciadores aprovados, com mais seguidores primeiro. */
export async function listarInfluenciadores(): Promise<InfluenciadorPublico[]> {
  const l = await bd.influenciador.findMany({ where: { estado: 'APROVADO' }, orderBy: [{ seguidores: 'desc' }, { criadoEm: 'asc' }], take: 200 });
  return l.map(paraInfluenciadorPublico);
}

export async function obterMeuPerfil(utilizadorId: string): Promise<InfluenciadorPerfil | null> {
  const i = await bd.influenciador.findUnique({ where: { utilizadorId } });
  return i ? paraPerfil(i) : null;
}

/** Cria ou actualiza o perfil do utilizador. Um perfil novo (ou recusado, corrigido) fica em análise. */
export async function guardarPerfil(utilizadorId: string, d: DadosInfluenciador, foto: File | null): Promise<InfluenciadorPerfil> {
  if (foto && !foto.type.startsWith('image/')) throw new ErroAplicacao('A foto tem de ser uma imagem.', 422, { foto: 'A foto tem de ser uma imagem.' });
  const existente = await bd.influenciador.findUnique({ where: { utilizadorId } });
  if (existente?.estado === 'SUSPENSO') throw conflito('O seu perfil está suspenso. Contacte a Billet.');

  const novaFoto = foto && foto.size > 0 ? await guardarFicheiro(foto) : null;
  const campos = {
    nomeArtistico: d.nomeArtistico, nicho: d.nicho, cidade: d.cidade, descricao: d.descricao, seguidores: d.seguidores,
    instagram: limparPerfil(d.instagram), tiktok: limparPerfil(d.tiktok), youtube: limparPerfil(d.youtube), facebook: limparPerfil(d.facebook),
    cacheBase: d.cacheBase, ...(novaFoto && { foto: novaFoto }),
  };
  let gravado: InfluenciadorBD;
  try {
    gravado = existente
      ? await bd.influenciador.update({ where: { id: existente.id }, data: { ...campos, ...((existente.estado === 'RECUSADO' || (existente.estado === 'APROVADO' && (d.nomeArtistico !== existente.nomeArtistico || d.descricao !== existente.descricao || !!novaFoto)))
          && { estado: 'PENDENTE', motivoRecusa: null }) } })
      : await bd.influenciador.create({ data: { ...campos, utilizadorId } });
  } catch (e) {
    if (novaFoto) await apagarFicheiros([novaFoto]);
    throw e;
  }
  if (novaFoto && existente?.foto) await apagarFicheiros([existente.foto]);
  if (!existente) {
    const u = await bd.utilizador.findUniqueOrThrow({ where: { id: utilizadorId } });
    await enviarEmail(u.email, () => modelos.aviso({
      nome: u.nome, assunto: 'Recebemos o seu cadastro de influenciador', titulo: 'Cadastro recebido',
      linhas: ['Recebemos o seu perfil de influenciador. A nossa equipa vai analisá-lo e avisamos assim que for aprovado.'],
      accao: { rotulo: 'Ver o meu perfil', caminho: '/publicitar/influenciador' },
    }));
  }
  return paraPerfil(gravado);
}

// ---------- administração ----------
export interface InfluenciadorAdmin extends InfluenciadorPerfil { utilizador: { nome: string; email: string; contacto?: string }; criadoEm: string }

export const paginasInfluenciadores = async (estado?: EstadoInfluenciador) => totalPaginas(await bd.influenciador.count({ where: estado ? { estado } : undefined }));

export async function listarInfluenciadoresAdmin(estado?: EstadoInfluenciador, pagina = 1): Promise<InfluenciadorAdmin[]> {
  const l = await bd.influenciador.findMany({ where: estado ? { estado } : undefined, include: { utilizador: true }, orderBy: { criadoEm: 'desc' }, skip: (pagina - 1) * POR_PAGINA_ADMIN, take: POR_PAGINA_ADMIN });
  return l.map((i) => ({
    ...paraPerfil(i), criadoEm: i.criadoEm.toISOString(),
    utilizador: { nome: i.utilizador.nome, email: i.utilizador.email, contacto: i.utilizador.contacto ?? undefined },
  }));
}

export async function decidirInfluenciador(id: string, decisao: 'APROVADO' | 'RECUSADO' | 'SUSPENSO', motivo?: string) {
  const i = await bd.influenciador.findUnique({ where: { id }, include: { utilizador: true } });
  if (!i) throw naoEncontrado('Influenciador não encontrado.');
  if (i.estado === decisao) throw conflito('O perfil já está neste estado.');
  await bd.influenciador.update({ where: { id }, data: { estado: decisao, motivoRecusa: decisao === 'APROVADO' ? null : motivo ?? null } });
  const aprovado = decisao === 'APROVADO';
  await enviarEmail(i.utilizador.email, () => modelos.aviso({
    nome: i.utilizador.nome,
    assunto: aprovado ? 'O seu perfil de influenciador foi aprovado' : 'Actualização do seu perfil de influenciador',
    titulo: aprovado ? 'Perfil aprovado' : decisao === 'SUSPENSO' ? 'Perfil suspenso' : 'Perfil não aprovado',
    linhas: aprovado
      ? ['O seu perfil já está visível para quem quer publicitar eventos. Quando receber uma proposta, avisamos por email.']
      : [decisao === 'SUSPENSO' ? 'O seu perfil de influenciador ficou suspenso.' : 'O seu perfil de influenciador não foi aprovado.', `Motivo: ${motivo ?? 'não indicado'}.`],
    accao: { rotulo: 'Ver o meu perfil', caminho: '/publicitar/influenciador' },
  }));
}
