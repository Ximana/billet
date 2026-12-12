import { exigirAdmin } from '@/servidor/autenticacao/sessao';
import { json, lerJson, manipulador } from '@/servidor/http';
import { decidirCampanha } from '@/servidor/servicos/campanhas';
import { esquemaDecisaoCampanha } from '@/servidor/validacao/esquemas';

export const POST = manipulador<{ id: string }>(async (req, { id }) => {
  await exigirAdmin();
  const { decisao, motivo } = esquemaDecisaoCampanha.parse(await lerJson(req));
  await decidirCampanha(id, decisao, motivo);
  return json({ estado: decisao });
});
