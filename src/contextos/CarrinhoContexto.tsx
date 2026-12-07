'use client';

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { usePersistido } from '@/ganchos/usePersistido';
import type { ItemCarrinho } from '@/tipos';

interface ValorCarrinho {
  itens: ItemCarrinho[];
  carregado: boolean;
  quantidadeTotal: number;
  adicionar: (itens: ItemCarrinho[]) => void;
  alterarQuantidade: (eventoId: string, tipoId: string, quantidade: number) => void;
  remover: (eventoId: string, tipoId: string) => void;
  limpar: () => void;
  /** Compra imediata (botão "Pagar" na página do evento), sem passar pelo carrinho. */
  compraDirecta: ItemCarrinho[] | null;
  definirCompraDirecta: (itens: ItemCarrinho[] | null) => void;
}

const CarrinhoContexto = createContext<ValorCarrinho | null>(null);

/** O carrinho vive no navegador; o servidor só vê o que for enviado no pedido e recalcula tudo. */
export function ProvedorCarrinho({ children }: { children: ReactNode }) {
  const [itens, setItens, carregado] = usePersistido<ItemCarrinho[]>('billet:carrinho:v2', []);
  const [compraDirecta, definirCompraDirecta] = useState<ItemCarrinho[] | null>(null);

  const adicionar = useCallback(
    (novos: ItemCarrinho[]) =>
      setItens((actuais) => {
        const copia = actuais.map((i) => ({ ...i }));
        for (const novo of novos) {
          const existente = copia.find((i) => i.eventoId === novo.eventoId && i.tipoId === novo.tipoId);
          if (existente) existente.quantidade = Math.min(existente.quantidade + novo.quantidade, 10);
          else copia.push({ ...novo });
        }
        return copia;
      }),
    [setItens],
  );

  const alterarQuantidade = useCallback(
    (eventoId: string, tipoId: string, quantidade: number) =>
      setItens((actuais) =>
        actuais.map((i) => (i.eventoId === eventoId && i.tipoId === tipoId ? { ...i, quantidade } : i)).filter((i) => i.quantidade > 0),
      ),
    [setItens],
  );

  const remover = useCallback(
    (eventoId: string, tipoId: string) => setItens((a) => a.filter((i) => !(i.eventoId === eventoId && i.tipoId === tipoId))),
    [setItens],
  );
  const limpar = useCallback(() => setItens([]), [setItens]);
  const quantidadeTotal = itens.reduce((s, i) => s + i.quantidade, 0);

  const valor = useMemo(
    () => ({ itens, carregado, quantidadeTotal, adicionar, alterarQuantidade, remover, limpar, compraDirecta, definirCompraDirecta }),
    [itens, carregado, quantidadeTotal, adicionar, alterarQuantidade, remover, limpar, compraDirecta],
  );
  return <CarrinhoContexto.Provider value={valor}>{children}</CarrinhoContexto.Provider>;
}

export function useCarrinho(): ValorCarrinho {
  const ctx = useContext(CarrinhoContexto);
  if (!ctx) throw new Error('useCarrinho deve ser usado dentro de <ProvedorCarrinho>.');
  return ctx;
}
