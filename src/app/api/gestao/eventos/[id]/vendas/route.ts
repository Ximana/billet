import { exigirUtilizador } from '@/servidor/autenticacao/sessao';
import { json, lerJson, manipulador } from '@/servidor/http';
import { alterarVendas } from '@/servidor/servicos/eventos';
import { esquemaVendas } from '@/servidor/validacao/esquemas';

export const PATCH = manipulador<{ id: string }>(async (req, { id }) => {
  const utilizador = await exigirUtilizador();
  const { encerradas } = esquemaVendas.parse(await lerJson(req));
  await alterarVendas(id, utilizador.id, encerradas, utilizador.papel === 'ADMIN');
  return json({ vendasEncerradas: encerradas });
});
