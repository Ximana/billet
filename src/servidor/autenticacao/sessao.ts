import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { SignJWT, jwtVerify } from 'jose';
import type { Utilizador } from '@/tipos';
import { COOKIE_PISTA, codificarPista } from '@/utilitarios/pista';
import { bd } from '../bd';
import { naoAutenticado, proibido } from '../erros';
import { garantirVerificado } from './verificacao';

const COOKIE = 'billet_sessao';
const DURACAO = 60 * 60 * 24 * 7;

function chave() {
  const segredo = process.env.SESSAO_SEGREDO;
  if (!segredo || segredo.length < 32) throw new Error('SESSAO_SEGREDO em falta ou com menos de 32 caracteres.');
  return new TextEncoder().encode(segredo);
}

const opcoes = () => ({ sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production', path: '/', maxAge: DURACAO });

/** Cookie legível pelo navegador só para desenhar o cabeçalho sem esperar pelo servidor (não autentica). */
export async function definirPista(u: Utilizador) {
  (await cookies()).set(COOKIE_PISTA, codificarPista({ nome: u.nome, emailVerificado: u.emailVerificado, papel: u.papel }), { ...opcoes(), httpOnly: false });
}

export async function limparPista() {
  (await cookies()).delete(COOKIE_PISTA);
}

export async function iniciarSessao(utilizador: Utilizador) {
  const token = await new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(utilizador.id)
    .setIssuedAt()
    .setExpirationTime(`${DURACAO}s`)
    .sign(chave());
  (await cookies()).set(COOKIE, token, { ...opcoes(), httpOnly: true });
  await definirPista(utilizador);
}

export async function terminarSessao() {
  (await cookies()).delete(COOKIE);
  await limparPista();
}

/**
 * Utilizador da sessão actual, ou null. Lê sempre da base de dados (contas apagadas perdem o acesso),
 * mas só as colunas necessárias, e a chamada é partilhada dentro do mesmo pedido (layout, página e guardas).
 */
export const obterUtilizadorActual = cache(async (): Promise<Utilizador | null> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, chave());
    if (!payload.sub) return null;
    const u = await bd.utilizador.findUnique({
      where: { id: payload.sub },
      select: { id: true, nome: true, email: true, contacto: true, papel: true, emailVerificadoEm: true, sessoesDesde: true, suspensoEm: true },
    });
    if (!u || u.suspensoEm) return null;
    // Sessões anteriores a uma redefinição de palavra-passe deixam de valer.
    if ((payload.iat ?? 0) < Math.floor(u.sessoesDesde.getTime() / 1000)) return null;
    return { id: u.id, nome: u.nome, email: u.email, contacto: u.contacto ?? undefined, papel: u.papel, emailVerificado: !!u.emailVerificadoEm };
  } catch {
    return null;
  }
});

/** Para Route Handlers: lança 401 se não houver sessão. */
export async function exigirUtilizador(): Promise<Utilizador> {
  const u = await obterUtilizadorActual();
  if (!u) throw naoAutenticado();
  return u;
}

/** Para Route Handlers que criam ou compram: exige sessão e email confirmado. */
export async function exigirUtilizadorVerificado(): Promise<Utilizador> {
  return garantirVerificado(await exigirUtilizador());
}

export async function exigirAdmin(): Promise<Utilizador> {
  const u = await exigirUtilizador();
  if (u.papel !== 'ADMIN') throw proibido();
  return u;
}

/** Para páginas: redirecciona para /entrar mantendo o destino. */
export async function exigirSessaoPagina(proximo: string): Promise<Utilizador> {
  const u = await obterUtilizadorActual();
  if (!u) redirect(`/entrar?proximo=${encodeURIComponent(proximo)}`);
  return u;
}

/** Para páginas de administração: não-administradores recebem 404 (não revela que a área existe). */
export async function exigirAdminPagina(proximo: string): Promise<Utilizador> {
  const u = await exigirSessaoPagina(proximo);
  if (u.papel !== 'ADMIN') notFound();
  return u;
}

/** Para páginas que exigem email confirmado: redirecciona para as instruções de confirmação. */
export async function exigirVerificadoPagina(proximo: string): Promise<Utilizador> {
  const u = await exigirSessaoPagina(proximo);
  if (!u.emailVerificado) redirect('/verificar-email?pendente=1');
  return u;
}
