import type { Utilizador } from '@/tipos';
import { proibido } from '../erros';

/** Lança 403 se o utilizador ainda não confirmou o email. */
export function garantirVerificado(utilizador: Utilizador): Utilizador {
  if (!utilizador.emailVerificado) throw proibido('Confirme o seu email para continuar.');
  return utilizador;
}
