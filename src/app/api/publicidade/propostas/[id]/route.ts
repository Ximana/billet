import { exigirUtilizadorVerificado } from '@/servidor/autenticacao/sessao';
import { json, lerJson, manipulador } from '@/servidor/http';
import { accaoProposta } from '@/servidor/servicos/campanhas';
import { esquemaAccaoProposta } from '@/servidor/validacao/esquemas';

/** Negociação do cachê: aceitar, recusar, contrapropor, cancelar ou enviar mensagem (publicitador e influenciador). */
export const POST = manipulador<{ id: string }>(async (req, { id }) => {
  const u = await exigirUtilizadorVerificado();
  return json(await accaoProposta(id, u.id, esquemaAccaoProposta.parse(await lerJson(req))));
});
