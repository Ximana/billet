import { terminarSessao } from '@/servidor/autenticacao/sessao';
import { json, manipulador } from '@/servidor/http';

export const POST = manipulador(async () => {
  await terminarSessao();
  return json({ ok: true });
});
