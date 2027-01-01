import { exigirAdmin } from '@/servidor/autenticacao/sessao';
import { json, lerJson, manipulador } from '@/servidor/http';
import { registar } from '@/servidor/registo';
import { cancelarCachePago } from '@/servidor/servicos/campanhas';
import { esquemaCancelarCache } from '@/servidor/validacao/esquemas';

export const POST = manipulador<{ id: string }>(async (req, { id }) => {
  const admin = await exigirAdmin();
  const { motivo } = esquemaCancelarCache.parse(await lerJson(req));
  await cancelarCachePago(id, motivo);
  await registar(admin, 'cache.cancelado', id, motivo);
  return json({ ok: true });
});
