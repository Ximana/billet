import { limitar } from '@/servidor/limitador';
import { exigirUtilizador } from '@/servidor/autenticacao/sessao';
import { json, lerJson, manipulador } from '@/servidor/http';
import { iniciarPagamento } from '@/servidor/servicos/pagamentos';
import { esquemaPagamento } from '@/servidor/validacao/esquemas';

export const POST = manipulador(async (req) => {
  const utilizador = await exigirUtilizador();
  await limitar(`pagamentos:${utilizador.id}`, 20, 10 * 60_000);
  const dados = esquemaPagamento.parse(await lerJson(req));
  return json(await iniciarPagamento(utilizador.id, dados), 201);
});
