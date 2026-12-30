import { registar } from '@/servidor/registo';
import { exigirAdmin } from '@/servidor/autenticacao/sessao';
import { json, lerJson, manipulador } from '@/servidor/http';
import { decidirEvento } from '@/servidor/servicos/administracao';
import { esquemaDecisao } from '@/servidor/validacao/esquemas';

/** Aprova, recusa (com motivo), arquiva ou republica um evento. */
export const POST = manipulador<{ id: string }>(async (req, { id }) => {
  const admin = await exigirAdmin();
  const { decisao, motivo } = esquemaDecisao.parse(await lerJson(req));
  await decidirEvento(id, decisao, motivo);
  await registar(admin, 'evento.decisao', id, decisao);
  return json({ estado: decisao });
});
