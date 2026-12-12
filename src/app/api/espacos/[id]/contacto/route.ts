import { exigirUtilizadorVerificado } from '@/servidor/autenticacao/sessao';
import { json, lerJson, manipulador } from '@/servidor/http';
import { contactarEspaco } from '@/servidor/servicos/espacos';
import { esquemaPedidoEspaco } from '@/servidor/validacao/esquemas';

/** Envia ao proprietário um pedido de informação (por email). */
export const POST = manipulador<{ id: string }>(async (req, { id }) => {
  const u = await exigirUtilizadorVerificado();
  await contactarEspaco(u, id, esquemaPedidoEspaco.parse(await lerJson(req)));
  return json({ ok: true }, 201);
});
