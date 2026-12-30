'use client';

import { createContext, useCallback, useContext, useMemo, type ReactNode } from 'react';
import { usePersistido } from '@/ganchos/usePersistido';

interface ValorFavoritos {
  favoritos: ReadonlySet<string>;
  alternar: (eventoId: string) => void;
  /** false até o navegador ler os favoritos guardados. */
  carregado: boolean;
  substituir: (ids: string[]) => void;
}

const FavoritosContexto = createContext<ValorFavoritos | null>(null);

/** Uma única leitura/escrita em localStorage para todos os cartões (em vez de uma por cartão). */
export function ProvedorFavoritos({ children }: { children: ReactNode }) {
  const [lista, setLista, carregado] = usePersistido<string[]>('billet:favoritos', []);
  const favoritos = useMemo(() => new Set(lista), [lista]);
  const alternar = useCallback(
    (id: string) => setLista((l) => (l.includes(id) ? l.filter((x) => x !== id) : [...l, id])),
    [setLista],
  );
  const valor = useMemo(() => ({ favoritos, alternar, carregado, substituir: setLista }), [favoritos, alternar, carregado, setLista]);
  return <FavoritosContexto.Provider value={valor}>{children}</FavoritosContexto.Provider>;
}

export function useFavoritos(): ValorFavoritos {
  const ctx = useContext(FavoritosContexto);
  if (!ctx) throw new Error('useFavoritos deve ser usado dentro de <ProvedorFavoritos>.');
  return ctx;
}
