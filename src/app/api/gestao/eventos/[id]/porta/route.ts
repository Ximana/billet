import { exigirUtilizadorVerificado } from '@/servidor/autenticacao/sessao';
import { json, lerJson, manipulador } from '@/servidor/http';
import { iniciarVendaPorta } from '@/servidor/servicos/porta';
import { esquemaPorta } from '@/servidor/validacao/esquemas';

/** «Comprar na porta»: cria o pedido (o pagamento segue por /api/pagamentos). */
export const POST = manipulador<{ id: string }>(async (req, { id }) => {
  const operador = await exigirUtilizadorVerificado();
  const dados = esquemaPorta.parse(await lerJson(req));
  return json(await iniciarVendaPorta(operador, id, dados), 201);
});
