import { IDIOMA_PADRAO, IDIOMAS } from './config';

/** O mesmo caminho sem o prefixo de idioma. */
export const semIdioma = (caminho: string) => caminho.replace(new RegExp(`^/(${IDIOMAS.join('|')})(?=/|$)`), '') || '/';

/** Endereço de um caminho num idioma (o português de Angola não tem prefixo). */
export const noIdioma = (idioma: string, caminho: string) =>
  idioma === IDIOMA_PADRAO ? caminho : `/${idioma}${caminho === '/' ? '' : caminho}`;

/** `hreflang` de um caminho em todos os idiomas. */
export const linguas = (caminho: string, base = '') => ({
  ...Object.fromEntries(IDIOMAS.map((i) => [i, base + noIdioma(i, caminho)])),
  'x-default': base + caminho,
});
