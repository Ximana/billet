'use client';

import type { ReactNode } from 'react';
import { ProvedorCarrinho } from '@/contextos/CarrinhoContexto';
import { ProvedorFavoritos } from '@/contextos/FavoritosContexto';
import { ProvedorSessao } from '@/contextos/SessaoContexto';

export function ProvedorGlobal({ children }: { children: ReactNode }) {
  return (
    <ProvedorSessao>
      <ProvedorFavoritos>
        <ProvedorCarrinho>{children}</ProvedorCarrinho>
      </ProvedorFavoritos>
    </ProvedorSessao>
  );
}
