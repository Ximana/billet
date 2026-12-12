import { exigirAdmin } from '@/servidor/autenticacao/sessao';
import { json, lerJson, manipulador } from '@/servidor/http';
import { decidirInfluenciador } from '@/servidor/servicos/influenciadores';
import { esquemaDecisaoInfluenciador } from '@/servidor/validacao/esquemas';

export const POST = manipulador<{ id: string }>(async (req, { id }) => {
  await exigirAdmin();
  const { decisao, motivo } = esquemaDecisaoInfluenciador.parse(await lerJson(req));
  await decidirInfluenciador(id, decisao, motivo);
  return json({ estado: decisao });
});
