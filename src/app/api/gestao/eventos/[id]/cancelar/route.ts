import { exigirUtilizadorVerificado } from '@/servidor/autenticacao/sessao';
import { json, lerJson, manipulador } from '@/servidor/http';
import { registar } from '@/servidor/registo';
import { cancelarEvento } from '@/servidor/servicos/anulacoes';
import { esquemaCancelamento } from '@/servidor/validacao/esquemas';

export const POST = manipulador<{ id: string }>(async (req, { id }) => {
  const u = await exigirUtilizadorVerificado();
  const { motivo } = esquemaCancelamento.parse(await lerJson(req));
  await cancelarEvento(id, u, motivo);
  await registar(u, 'evento.cancelado', id, motivo);
  return json({ estado: 'CANCELADO' });
});
