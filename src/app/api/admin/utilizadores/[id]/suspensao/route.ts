import { exigirAdmin } from '@/servidor/autenticacao/sessao';
import { json, lerJson, manipulador } from '@/servidor/http';
import { registar } from '@/servidor/registo';
import { suspenderConta } from '@/servidor/servicos/administracao';
import { esquemaSuspensao } from '@/servidor/validacao/esquemas';

export const POST = manipulador<{ id: string }>(async (req, { id }) => {
  const admin = await exigirAdmin();
  const { suspender, motivo } = esquemaSuspensao.parse(await lerJson(req));
  await suspenderConta(id, suspender, admin.id);
  await registar(admin, suspender ? 'utilizador.suspenso' : 'utilizador.reactivado', id, motivo);
  return json({ ok: true });
});
