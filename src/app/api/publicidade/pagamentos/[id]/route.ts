import { exigirUtilizadorVerificado } from '@/servidor/autenticacao/sessao';
import { json, manipulador } from '@/servidor/http';
import { consultarPagamentoPublicidade } from '@/servidor/servicos/pagamentosPublicidade';

export const dynamic = 'force-dynamic';

export const GET = manipulador<{ id: string }>(async (_req, { id }) => {
  const u = await exigirUtilizadorVerificado();
  return json(await consultarPagamentoPublicidade(u.id, id));
});
