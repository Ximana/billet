import { exigirUtilizadorVerificado } from '@/servidor/autenticacao/sessao';
import { json, manipulador } from '@/servidor/http';
import { resumoEntrada } from '@/servidor/servicos/ingressos';

export const dynamic = 'force-dynamic';

/** Quantos ingressos existem e quantos já entraram (para o painel da porta). */
export const GET = manipulador<{ id: string }>(async (_req, { id }) => {
  const operador = await exigirUtilizadorVerificado();
  return json(await resumoEntrada(operador, id));
});
