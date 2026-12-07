import { exigirUtilizador } from '@/servidor/autenticacao/sessao';
import { json, manipulador } from '@/servidor/http';
import { consultarPagamento } from '@/servidor/servicos/pagamentos';

export const dynamic = 'force-dynamic';

export const GET = manipulador<{ id: string }>(async (_req, { id }) => {
  const utilizador = await exigirUtilizador();
  return json(await consultarPagamento(utilizador.id, id));
});
