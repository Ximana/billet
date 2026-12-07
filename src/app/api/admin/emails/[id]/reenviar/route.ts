import { exigirAdmin } from '@/servidor/autenticacao/sessao';
import { json, manipulador } from '@/servidor/http';
import { reenviar } from '@/servidor/servicos/administracao';

export const POST = manipulador<{ id: string }>(async (_req, { id }) => {
  await exigirAdmin();
  return json({ enviado: await reenviar(id) });
});
