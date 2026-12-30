import 'server-only';
import { bd } from './bd';

/** Regista quem fez o quê. Uma falha aqui nunca desfaz a acção. */
export async function registar(actor: { id: string; email: string }, accao: string, alvo: string, detalhe?: string) {
  try {
    await bd.registoAccao.create({ data: { actorId: actor.id, actorEmail: actor.email, accao, alvo, detalhe: detalhe?.slice(0, 500) } });
  } catch (e) {
    console.error('[registo]', accao, e);
  }
}
