import 'server-only';
import { createHash, randomInt, timingSafeEqual } from 'node:crypto';
import { bd } from '../bd';
import { ErroAplicacao } from '../erros';
import { enviarEmail, modelos } from '../email';

const MINUTOS = 10;
const MAX_TENTATIVAS = 5;
const hashDe = (utilizadorId: string, codigo: string) => createHash('sha256').update(`${utilizadorId}:${codigo}`).digest();

/** Activado com ADMIN_DOIS_FACTORES="true" (exige envio de email a funcionar). */
export const exigeCodigo = (u: { papel: string }) => u.papel === 'ADMIN' && process.env.ADMIN_DOIS_FACTORES === 'true';

export async function enviarCodigoAcesso(u: { id: string; nome: string; email: string }) {
  const codigo = String(randomInt(0, 1_000_000)).padStart(6, '0');
  const dados = { codigoHash: hashDe(u.id, codigo).toString('hex'), expiraEm: new Date(Date.now() + MINUTOS * 60_000), tentativas: 0 };
  await bd.codigoAcesso.upsert({ where: { utilizadorId: u.id }, update: dados, create: { utilizadorId: u.id, ...dados } });
  await enviarEmail(u.email, () => modelos.aviso({
    nome: u.nome, assunto: `Código de acesso: ${codigo}`, titulo: 'Código de acesso',
    linhas: [`O seu código de acesso é ${codigo}.`, `É válido durante ${MINUTOS} minutos. Se não foi você, mude já a palavra-passe.`],
  }));
}

/** Uso único, com número limitado de tentativas. */
export async function confirmarCodigoAcesso(utilizadorId: string, codigo: string) {
  const invalido = () => new ErroAplicacao('Código inválido ou expirado. Peça um novo.', 401);
  const r = await bd.codigoAcesso.updateMany({
    where: { utilizadorId, expiraEm: { gt: new Date() }, tentativas: { lt: MAX_TENTATIVAS } }, data: { tentativas: { increment: 1 } },
  });
  if (r.count === 0) throw invalido();
  const guardado = await bd.codigoAcesso.findUnique({ where: { utilizadorId } });
  if (!guardado || !timingSafeEqual(Buffer.from(guardado.codigoHash, 'hex'), hashDe(utilizadorId, codigo))) throw invalido();
  const usado = await bd.codigoAcesso.deleteMany({ where: { utilizadorId, codigoHash: guardado.codigoHash } });
  if (usado.count === 0) throw invalido();
}
