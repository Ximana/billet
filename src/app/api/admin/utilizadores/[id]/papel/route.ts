import { registar } from '@/servidor/registo';
import { exigirAdmin } from '@/servidor/autenticacao/sessao';
import { json, lerJson, manipulador } from '@/servidor/http';
import { alterarPapel } from '@/servidor/servicos/administracao';
import { esquemaPapel } from '@/servidor/validacao/esquemas';

export const PATCH = manipulador<{ id: string }>(async (req, { id }) => {
  const admin = await exigirAdmin();
  const { papel } = esquemaPapel.parse(await lerJson(req));
  await alterarPapel(id, papel, admin.id);
  await registar(admin, 'utilizador.papel', id, papel);
  return json({ papel });
});
