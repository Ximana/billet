'use client';

import { createContext, useCallback, useContext, type ReactNode } from 'react';
import { IDIOMA_PADRAO, type Idioma } from './config';
import { traduzir, type Tradutor } from './traduzir';

const Contexto = createContext<Idioma>(IDIOMA_PADRAO);

export function ProvedorIdioma({ idioma, children }: { idioma: Idioma; children: ReactNode }) {
  return <Contexto.Provider value={idioma}>{children}</Contexto.Provider>;
}

export const useIdioma = () => useContext(Contexto);

/** `const t = useT(); t('Restam {n} lugares', { n })` */
export function useT(): Tradutor {
  const idioma = useIdioma();
  return useCallback<Tradutor>((texto, variaveis) => traduzir(idioma, texto, variaveis), [idioma]);
}
