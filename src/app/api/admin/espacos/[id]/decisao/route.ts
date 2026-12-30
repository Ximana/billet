import { registar } from '@/servidor/registo';
import { exigirAdmin } from '@/servidor/autenticacao/sessao';
import { json, lerJson, manipulador } from '@/servidor/http';
import { decidirEspaco } from '@/servidor/servicos/espacos';
import { esquemaDecisaoEspaco } from '@/servidor/validacao/esquemas';

export const POST = manipulador<{ id: string }>(async (req, { id }) => {
  const admin = await exigirAdmin();
  const { decisao, motivo } = esquemaDecisaoEspaco.parse(await lerJson(req));
  await decidirEspaco(id, decisao, motivo);
  await registar(admin, 'espaco.decisao', id, decisao);
  return json({ ok: true });
});
