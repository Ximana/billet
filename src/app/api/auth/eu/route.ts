import { definirPista, limparPista, obterUtilizadorActual } from '@/servidor/autenticacao/sessao';
import { json, manipulador } from '@/servidor/http';

export const dynamic = 'force-dynamic';

/** Estado actual da sessão. Também renova a «pista» de interface (ex.: depois de confirmar o email). */
export const GET = manipulador(async () => {
  const utilizador = await obterUtilizadorActual();
  if (utilizador) await definirPista(utilizador);
  else await limparPista();
  return json(utilizador, 200, { 'Cache-Control': 'private, no-store' });
});
