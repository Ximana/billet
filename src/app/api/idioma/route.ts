import { idiomaDoPedido } from '@/i18n/servidor';
import { obterUtilizadorActual } from '@/servidor/autenticacao/sessao';
import { bd } from '@/servidor/bd';
import { json, manipulador } from '@/servidor/http';

/** Guarda na conta o idioma escolhido no cabeçalho (cookie), usado nos emails. Sem sessão não faz nada. */
export const POST = manipulador(async (req) => {
  const sessao = await obterUtilizadorActual();
  if (sessao) await bd.utilizador.update({ where: { id: sessao.id }, data: { idioma: idiomaDoPedido(req) } });
  return json({ ok: true });
});
