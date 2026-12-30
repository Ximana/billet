import { registar } from '@/servidor/registo';
import { exigirAdmin } from '@/servidor/autenticacao/sessao';
import { json, manipulador } from '@/servidor/http';
import { reenviar } from '@/servidor/servicos/administracao';

export const POST = manipulador<{ id: string }>(async (_req, { id }) => {
  const admin = await exigirAdmin();
  await registar(admin, 'email.reenviado', id);
  return json({ enviado: await reenviar(id) });
});
