import { cookies } from 'next/headers';
import { COOKIE_IDIOMA, IDIOMA_PADRAO, paraIdioma, eIdioma, type Idioma } from './config';

/** Idioma de um pedido à API (cookie). */
export function idiomaDoPedido(req: Request): Idioma {
  const m = req.headers.get('cookie')?.match(new RegExp(`(?:^|;\\s*)${COOKIE_IDIOMA}=([^;]+)`));
  return paraIdioma(m?.[1]);
}

/** O idioma que a pessoa escolheu (cookie), ou null se nunca escolheu. */
export async function idiomaEscolhido(): Promise<Idioma | null> {
  try {
    const v = (await cookies()).get(COOKIE_IDIOMA)?.value;
    return eIdioma(v) ? v : null;
  } catch {
    return null;
  }
}

/** Idioma do pedido em curso, para serviços (ex.: emails). Fora de um pedido (tarefas, testes) devolve o padrão. */
export async function idiomaActual(): Promise<Idioma> {
  try {
    return paraIdioma((await cookies()).get(COOKIE_IDIOMA)?.value);
  } catch {
    return IDIOMA_PADRAO;
  }
}
