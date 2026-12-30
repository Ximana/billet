import { VERSAO_TERMOS } from '@/config/empresa';
import { limitar } from '@/servidor/limitador';
import { exigirUtilizadorVerificado } from '@/servidor/autenticacao/sessao';
import { json, lerJson, manipulador } from '@/servidor/http';
import { criarPedido } from '@/servidor/servicos/pedidos';
import { esquemaPedido } from '@/servidor/validacao/esquemas';

export const POST = manipulador(async (req) => {
  const utilizador = await exigirUtilizadorVerificado();
  await limitar(`pedidos:${utilizador.id}`, 20, 10 * 60_000);
  const { itens } = esquemaPedido.parse(await lerJson(req));
  return json(await criarPedido(utilizador.id, itens, { termos: VERSAO_TERMOS }), 201);
});
