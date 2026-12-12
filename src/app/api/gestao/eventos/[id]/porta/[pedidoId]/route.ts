import { exigirUtilizadorVerificado } from '@/servidor/autenticacao/sessao';
import { json, lerJson, manipulador } from '@/servidor/http';
import { entrarVendaPorta, obterVendaPorta } from '@/servidor/servicos/porta';
import { esquemaAccaoPorta } from '@/servidor/validacao/esquemas';

export const dynamic = 'force-dynamic';

export const GET = manipulador<{ id: string; pedidoId: string }>(async (_req, { id, pedidoId }) => {
  const operador = await exigirUtilizadorVerificado();
  return json(await obterVendaPorta(operador, id, pedidoId));
});

export const POST = manipulador<{ id: string; pedidoId: string }>(async (req, { id, pedidoId }) => {
  const operador = await exigirUtilizadorVerificado();
  esquemaAccaoPorta.parse(await lerJson(req));
  return json(await entrarVendaPorta(operador, id, pedidoId));
});
