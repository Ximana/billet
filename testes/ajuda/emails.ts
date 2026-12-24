import { expect, vi } from 'vitest';
import { enviarEmail } from '@/servidor/email';
import type { Mensagem } from '@/servidor/email/modelos';

type Chamada = { para: string; mensagem: Mensagem };

export const emailsEnviados = (): Chamada[] =>
  vi.mocked(enviarEmail).mock.calls.map(([para, m]) => ({ para, mensagem: typeof m === 'function' ? m('pt-AO') : m }));

export const ultimoEmail = (): Chamada | undefined => emailsEnviados().at(-1);

export const limparEmails = () => vi.mocked(enviarEmail).mockClear();

/** Extrai o token de uma ligação `...?token=XXXX` do texto do último email. */
export function tokenDoUltimoEmail(): string {
  const m = ultimoEmail()?.mensagem.texto.match(/token=([\w-]+)/);
  expect(m, 'o último email devia conter uma ligação com token').toBeTruthy();
  return m![1];
}
