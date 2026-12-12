import { exigirUtilizador } from '@/servidor/autenticacao/sessao';
import { json, manipulador } from '@/servidor/http';
import { ingressosDoPedido } from '@/servidor/servicos/ingressos';

export const dynamic = 'force-dynamic';

export const GET = manipulador<{ id: string }>(async (_req, { id }) => {
  const u = await exigirUtilizador();
  return json(await ingressosDoPedido(u.id, id));
});
