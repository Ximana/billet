'use client';

import type { ReactNode } from 'react';
import { Sincronizacao } from '@/componentes/Sincronizacao';
import { ProvedorCarrinho } from '@/contextos/CarrinhoContexto';
import { ProvedorFavoritos } from '@/contextos/FavoritosContexto';
import { ProvedorSessao } from '@/contextos/SessaoContexto';

export function ProvedorGlobal({ children }: { children: ReactNode }) {
  return (
    <ProvedorSessao>
      <ProvedorFavoritos>
        <ProvedorCarrinho>
          <Sincronizacao />
          {children}
        </ProvedorCarrinho>
      </ProvedorFavoritos>
    </ProvedorSessao>
  );
}
