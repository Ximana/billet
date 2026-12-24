'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { IconeFechar } from './Icones';
import { useT } from '@/i18n/cliente';

interface Props {
  aberta: boolean;
  titulo: string;
  aoFechar: () => void;
  children: ReactNode;
}

/**
 * Painel lateral (drawer) acessível: desliza da direita, bloqueia o scroll da página, fecha com Esc, ao tocar fora
 * ou no X, e devolve o foco ao elemento que o abriu. Está sempre no DOM (escondido) para a animação de saída funcionar.
 */
export function Gaveta({ aberta, titulo, aoFechar, children }: Props) {
  const tr = useT();
  const botaoFechar = useRef<HTMLButtonElement>(null);
  const origem = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!aberta) return;
    origem.current = document.activeElement as HTMLElement | null;
    const anterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && aoFechar();
    document.addEventListener('keydown', tecla);
    // Depois de a animação começar, leva o foco para dentro do painel.
    const t = window.setTimeout(() => botaoFechar.current?.focus(), 50);
    return () => {
      window.clearTimeout(t);
      document.body.style.overflow = anterior;
      document.removeEventListener('keydown', tecla);
      origem.current?.focus?.();
    };
  }, [aberta, aoFechar]);

  return (
    <>
      <div className={`gaveta__fundo${aberta ? ' gaveta__fundo--visivel' : ''}`} onClick={aoFechar} aria-hidden="true" />
      <aside className={`gaveta${aberta ? ' gaveta--aberta' : ''}`} role="dialog" aria-modal="true" aria-label={titulo} aria-hidden={!aberta}>
        <header className="gaveta__topo">
          <h2>{titulo}</h2>
          <button ref={botaoFechar} type="button" className="gaveta__fechar" aria-label={tr('Fechar')} onClick={aoFechar}>
            <IconeFechar />
          </button>
        </header>
        <div className="gaveta__corpo">{children}</div>
      </aside>
    </>
  );
}
