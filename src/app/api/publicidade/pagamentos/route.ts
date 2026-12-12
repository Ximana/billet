import { exigirUtilizadorVerificado } from '@/servidor/autenticacao/sessao';
import { json, lerJson, manipulador } from '@/servidor/http';
import { iniciarPagamentoPublicidade } from '@/servidor/servicos/pagamentosPublicidade';
import { esquemaPagamentoPublicidade } from '@/servidor/validacao/esquemas';

export const POST = manipulador(async (req) => {
  const u = await exigirUtilizadorVerificado();
  const dados = esquemaPagamentoPublicidade.parse(await lerJson(req));
  return json(await iniciarPagamentoPublicidade(u.id, dados), 201);
});
