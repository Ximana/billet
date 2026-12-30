import { registar } from '@/servidor/registo';
import { exigirAdmin } from '@/servidor/autenticacao/sessao';
import { json, manipulador } from '@/servidor/http';
import { marcarReembolsado } from '@/servidor/servicos/administracao';

export const POST = manipulador<{ id: string }>(async (_req, { id }) => {
  const admin = await exigirAdmin();
  await marcarReembolsado(id);
  await registar(admin, 'reembolso.pedido', id);
  return json({ estado: 'REEMBOLSADO' });
});
