import { exigirAdmin } from '@/servidor/autenticacao/sessao';
import { json, lerJson, manipulador } from '@/servidor/http';
import { decidirEspaco } from '@/servidor/servicos/espacos';
import { esquemaDecisaoEspaco } from '@/servidor/validacao/esquemas';

export const POST = manipulador<{ id: string }>(async (req, { id }) => {
  await exigirAdmin();
  const { decisao, motivo } = esquemaDecisaoEspaco.parse(await lerJson(req));
  await decidirEspaco(id, decisao, motivo);
  return json({ ok: true });
});
