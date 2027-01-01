import 'server-only';
import { createHash, randomBytes } from 'node:crypto';
import type { Utilizador } from '@/tipos';
import { bd } from '../bd';
import { ErroAplicacao, conflito } from '../erros';
import { HASH_FICTICIO, gerarHash, verificarPalavraPasse } from '../autenticacao/palavraPasse';
import { enviarEmail, ligacao, modelos } from '../email';
import { idiomaActual, idiomaEscolhido } from '@/i18n/servidor';
import { VERSAO_TERMOS } from '@/config/empresa';

type Linha = { id: string; nome: string; email: string; contacto: string | null; papel: 'UTILIZADOR' | 'ADMIN'; emailVerificadoEm: Date | null };
const paraUtilizador = (u: Linha): Utilizador => ({
  id: u.id, nome: u.nome, email: u.email, contacto: u.contacto ?? undefined, papel: u.papel, emailVerificado: !!u.emailVerificadoEm,
});
const hashDoToken = (token: string) => createHash('sha256').update(token).digest('hex');
const novoToken = () => randomBytes(32).toString('base64url');

const HORAS_VERIFICACAO = 24;

/** Cria um token de verificação (invalida os anteriores) e envia o email. */
async function enviarVerificacao(u: { id: string; nome: string; email: string }) {
  const token = novoToken();
  await bd.verificacaoEmail.deleteMany({ where: { utilizadorId: u.id, usadoEm: null } });
  await bd.verificacaoEmail.create({
    data: { utilizadorId: u.id, tokenHash: hashDoToken(token), expiraEm: new Date(Date.now() + HORAS_VERIFICACAO * 3_600_000) },
  });
  await enviarEmail(u.email, () => modelos.verificarEmail({ nome: u.nome, url: ligacao(`/verificar-email?token=${token}`) }));
}

export async function registarUtilizador(d: { nome: string; email: string; contacto: string; palavraPasse: string }): Promise<Utilizador> {
  if (await bd.utilizador.findUnique({ where: { email: d.email } })) {
    throw conflito('Este email já está registado.');
  }
  const u = await bd.utilizador.create({
    data: { nome: d.nome, email: d.email, contacto: d.contacto, palavraPasseHash: await gerarHash(d.palavraPasse), idioma: await idiomaActual(), termosVersao: VERSAO_TERMOS, termosAceitesEm: new Date() },
  });
  await enviarVerificacao(u);
  return paraUtilizador(u);
}

export async function autenticarUtilizador(email: string, palavraPasse: string): Promise<Utilizador> {
  const u = await bd.utilizador.findUnique({ where: { email } });
  const valida = await verificarPalavraPasse(palavraPasse, u?.palavraPasseHash ?? HASH_FICTICIO);
  if (!u || !valida) throw new ErroAplicacao('Email ou palavra-passe incorrectos.', 401);
  if (u.suspensoEm) throw new ErroAplicacao('A sua conta está suspensa. Contacte a Billet.', 403);
  const idioma = await idiomaEscolhido();
  if (idioma && idioma !== u.idioma) await bd.utilizador.update({ where: { id: u.id }, data: { idioma } });
  return paraUtilizador(u);
}

export async function reenviarVerificacao(utilizadorId: string) {
  const u = await bd.utilizador.findUnique({ where: { id: utilizadorId } });
  if (!u) throw new ErroAplicacao('Utilizador não encontrado.', 404);
  if (u.emailVerificadoEm) throw conflito('O seu email já está confirmado.');
  await enviarVerificacao(u);
}

/**
 * Confirma o email (token de uso único). Só neste momento é que os ingressos oferecidos a este endereço
 * passam para a conta: registar-se com o email de outra pessoa não dá acesso aos ingressos dela.
 */
export async function verificarEmail(token: string): Promise<void> {
  const invalido = () => new ErroAplicacao('Esta ligação é inválida ou expirou. Peça uma nova na sua conta.', 400);
  const v = await bd.verificacaoEmail.findUnique({ where: { tokenHash: hashDoToken(token) }, include: { utilizador: true } });
  if (!v || v.usadoEm || v.expiraEm < new Date()) throw invalido();
  const u = v.utilizador;

  await bd.$transaction(async (tx) => {
    const usado = await tx.verificacaoEmail.updateMany({ where: { id: v.id, usadoEm: null }, data: { usadoEm: new Date() } });
    if (usado.count === 0) throw invalido();
    await tx.utilizador.update({ where: { id: u.id }, data: { emailVerificadoEm: u.emailVerificadoEm ?? new Date() } });
    await tx.ingresso.updateMany({ where: { utilizadorId: null, emailDestinatario: u.email }, data: { utilizadorId: u.id, emailDestinatario: null } });
  });
  if (!u.emailVerificadoEm) await enviarEmail(u.email, () => modelos.boasVindas(u.nome));
}

/** Envia a ligação de redefinição. Não revela se o email existe (a resposta da API é sempre a mesma). */
export async function pedirRedefinicao(email: string) {
  const u = await bd.utilizador.findUnique({ where: { email } });
  if (!u) return;
  const token = novoToken();
  await bd.redefinicaoPalavraPasse.deleteMany({ where: { utilizadorId: u.id, usadoEm: null } });
  await bd.redefinicaoPalavraPasse.create({
    data: { utilizadorId: u.id, tokenHash: hashDoToken(token), expiraEm: new Date(Date.now() + 60 * 60_000) },
  });
  await enviarEmail(u.email, () => modelos.redefinirPalavraPasse({ nome: u.nome, url: ligacao(`/redefinir-palavra-passe?token=${token}`) }));
}

/** Token de uso único. Termina todas as sessões abertas e actualiza a palavra-passe. */
export async function redefinirPalavraPasse(token: string, palavraPasse: string) {
  const invalido = () => new ErroAplicacao('Esta ligação é inválida ou expirou. Peça uma nova.', 400);
  const r = await bd.redefinicaoPalavraPasse.findUnique({ where: { tokenHash: hashDoToken(token) } });
  if (!r || r.usadoEm || r.expiraEm < new Date()) throw invalido();

  const hash = await gerarHash(palavraPasse);
  await bd.$transaction(async (tx) => {
    const usado = await tx.redefinicaoPalavraPasse.updateMany({ where: { id: r.id, usadoEm: null }, data: { usadoEm: new Date() } });
    if (usado.count === 0) throw invalido();
    await tx.utilizador.update({ where: { id: r.utilizadorId }, data: { palavraPasseHash: hash, sessoesDesde: new Date() } });
  });
}
