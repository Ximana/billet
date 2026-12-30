import { registar } from '@/servidor/registo';
import { exigirAdmin } from '@/servidor/autenticacao/sessao';
import { json, lerJson, manipulador } from '@/servidor/http';
import { decidirCampanha } from '@/servidor/servicos/campanhas';
import { esquemaDecisaoCampanha } from '@/servidor/validacao/esquemas';

export const POST = manipulador<{ id: string }>(async (req, { id }) => {
  const admin = await exigirAdmin();
  const { decisao, motivo } = esquemaDecisaoCampanha.parse(await lerJson(req));
  await decidirCampanha(id, decisao, motivo);
  await registar(admin, 'campanha.decisao', id, decisao);
  return json({ estado: decisao });
});
