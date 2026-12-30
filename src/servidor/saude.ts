import 'server-only';
import { bd } from './bd';

const MANUTENCAO = 'manutencao';
/** A tarefa corre a cada 1 a 5 minutos; passados 15 sem correr, há um problema. */
export const ATRASO_MAXIMO_MIN = 15;

export async function registarManutencao(agora = new Date()) {
  await bd.sinal.upsert({ where: { chave: MANUTENCAO }, create: { chave: MANUTENCAO, em: agora }, update: { em: agora } });
}

export interface Saude { ok: boolean; baseDeDados: boolean; manutencao: 'ok' | 'atrasada' | 'nunca' | 'desconhecida' }

export async function verificarSaude(agora = new Date()): Promise<Saude> {
  try {
    const s = await bd.sinal.findUnique({ where: { chave: MANUTENCAO } });
    const manutencao = !s ? 'nunca' : agora.getTime() - s.em.getTime() > ATRASO_MAXIMO_MIN * 60_000 ? 'atrasada' : 'ok';
    return { ok: manutencao === 'ok', baseDeDados: true, manutencao };
  } catch (e) {
    console.error('[saude]', e);
    return { ok: false, baseDeDados: false, manutencao: 'desconhecida' };
  }
}
