import { exigirUtilizador } from '@/servidor/autenticacao/sessao';
import { json, lerJson, manipulador } from '@/servidor/http';
import { validarIngresso } from '@/servidor/servicos/ingressos';
import { esquemaValidacao } from '@/servidor/validacao/esquemas';

/** Controlo de acessos à porta do evento. */
export const POST = manipulador(async (req) => {
  const operador = await exigirUtilizador();
  const { codigo, eventoId, forcar } = esquemaValidacao.parse(await lerJson(req));
  return json(await validarIngresso(operador, codigo, eventoId, forcar));
});
