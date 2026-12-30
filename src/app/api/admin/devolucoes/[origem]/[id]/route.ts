import { registar } from '@/servidor/registo';
import { exigirAdmin } from '@/servidor/autenticacao/sessao';
import { naoEncontrado } from '@/servidor/erros';
import { json, manipulador } from '@/servidor/http';
import { marcarDevolvido } from '@/servidor/servicos/administracao';

/** Regista que um pagamento sem contrapartida foi devolvido. */
export const POST = manipulador<{ origem: string; id: string }>(async (_req, { origem, id }) => {
  const admin = await exigirAdmin();
  if (origem !== 'INGRESSOS' && origem !== 'PUBLICIDADE' && origem !== 'ANULACAO') throw naoEncontrado();
  await marcarDevolvido(origem, id);
  await registar(admin, 'reembolso.pagamento', id);
  return json({ ok: true });
});
