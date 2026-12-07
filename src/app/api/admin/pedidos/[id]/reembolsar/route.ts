import { exigirAdmin } from '@/servidor/autenticacao/sessao';
import { json, manipulador } from '@/servidor/http';
import { marcarReembolsado } from '@/servidor/servicos/administracao';

export const POST = manipulador<{ id: string }>(async (_req, { id }) => {
  await exigirAdmin();
  await marcarReembolsado(id);
  return json({ estado: 'REEMBOLSADO' });
});
