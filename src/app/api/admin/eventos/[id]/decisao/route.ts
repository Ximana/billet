import { exigirAdmin } from '@/servidor/autenticacao/sessao';
import { json, lerJson, manipulador } from '@/servidor/http';
import { decidirEvento } from '@/servidor/servicos/administracao';
import { esquemaDecisao } from '@/servidor/validacao/esquemas';

/** Aprova, recusa (com motivo), arquiva ou republica um evento. */
export const POST = manipulador<{ id: string }>(async (req, { id }) => {
  await exigirAdmin();
  const { decisao, motivo } = esquemaDecisao.parse(await lerJson(req));
  await decidirEvento(id, decisao, motivo);
  return json({ estado: decisao });
});
