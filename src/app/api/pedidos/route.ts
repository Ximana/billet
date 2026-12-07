import { exigirUtilizadorVerificado } from '@/servidor/autenticacao/sessao';
import { json, lerJson, manipulador } from '@/servidor/http';
import { criarPedido } from '@/servidor/servicos/pedidos';
import { esquemaPedido } from '@/servidor/validacao/esquemas';

export const POST = manipulador(async (req) => {
  const utilizador = await exigirUtilizadorVerificado();
  const { itens } = esquemaPedido.parse(await lerJson(req));
  return json(await criarPedido(utilizador.id, itens), 201);
});
