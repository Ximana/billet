export const IDIOMAS = ['pt-AO', 'pt-PT', 'en'] as const;
export type Idioma = (typeof IDIOMAS)[number];

export const IDIOMA_PADRAO: Idioma = 'pt-AO';
export const COOKIE_IDIOMA = 'billet_idioma';

export const NOMES_IDIOMAS: Record<Idioma, { nome: string; curto: string }> = {
  'pt-AO': { nome: 'Português (Angola)', curto: 'AO' },
  'pt-PT': { nome: 'Português (Portugal)', curto: 'PT' },
  en: { nome: 'English', curto: 'EN' },
};

export const eIdioma = (v: unknown): v is Idioma => (IDIOMAS as readonly unknown[]).includes(v);
export const paraIdioma = (v: unknown): Idioma => (eIdioma(v) ? v : IDIOMA_PADRAO);
