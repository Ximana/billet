'use client';

import { useEffect, useState, type Dispatch, type SetStateAction } from 'react';

/** Estado guardado em localStorage. `carregado` só fica true depois de ler o armazenamento (evita erros de hidratação). */
export function usePersistido<T>(chave: string, inicial: T): [T, Dispatch<SetStateAction<T>>, boolean] {
  const [valor, setValor] = useState<T>(inicial);
  const [carregado, setCarregado] = useState(false);

  useEffect(() => {
    try {
      const guardado = localStorage.getItem(chave);
      if (guardado) setValor(JSON.parse(guardado) as T);
    } catch {
      /* armazenamento indisponível: continua com o valor inicial */
    }
    setCarregado(true);
  }, [chave]);

  useEffect(() => {
    if (!carregado) return;
    try {
      localStorage.setItem(chave, JSON.stringify(valor));
    } catch {
      /* ignorar */
    }
  }, [chave, valor, carregado]);

  return [valor, setValor, carregado];
}
