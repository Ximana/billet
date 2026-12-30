'use client';

import { useEffect, useRef, useState } from 'react';
import { noIdioma, semIdioma } from '@/i18n/enderecos';
import { useIdioma, useT } from '@/i18n/cliente';
import { COOKIE_IDIOMA, IDIOMAS, NOMES_IDIOMAS, type Idioma } from '@/i18n/config';

export function SeletorIdioma() {
  const idioma = useIdioma();
  const t = useT();
  const [aberto, setAberto] = useState(false);
  const caixa = useRef<HTMLDivElement>(null);
  const botao = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!aberto) return;
    const fora = (e: PointerEvent) => {
      if (caixa.current && !caixa.current.contains(e.target as Node)) setAberto(false);
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAberto(false);
        botao.current?.focus();
      }
    };
    document.addEventListener('pointerdown', fora);
    document.addEventListener('keydown', tecla);
    return () => {
      document.removeEventListener('pointerdown', fora);
      document.removeEventListener('keydown', tecla);
    };
  }, [aberto]);

  async function escolher(novo: Idioma) {
    setAberto(false);
    if (novo === idioma) return;
    document.cookie = `${COOKIE_IDIOMA}=${novo}; path=/; max-age=31536000; samesite=lax`;
    // Guarda a preferência na conta (se houver sessão), para os emails. Uma falha não impede a mudança.
    await fetch('/api/idioma', { method: 'POST' }).catch(() => null);
    // Num endereço com prefixo (/en/…) é preciso mudar também o endereço.
    window.location.assign(noIdioma(novo, semIdioma(window.location.pathname)) + window.location.search);
  }

  return (
    <div className="idioma-menu" ref={caixa}>
      <button
        ref={botao}
        type="button"
        className="idioma-menu__botao"
        aria-haspopup="menu"
        aria-expanded={aberto}
        aria-label={`${t('Idioma')}: ${NOMES_IDIOMAS[idioma].nome}`}
        onClick={() => setAberto((a) => !a)}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3c2.6 2.7 2.6 15.3 0 18M12 3c-2.6 2.7-2.6 15.3 0 18" />
        </svg>
        <span>{NOMES_IDIOMAS[idioma].curto}</span>
      </button>
      {aberto && (
        <div className="idioma-menu__lista" role="menu">
          {IDIOMAS.map((i) => (
            <button key={i} type="button" role="menuitemradio" aria-checked={i === idioma} lang={i} onClick={() => escolher(i)}>
              <span>{NOMES_IDIOMAS[i].nome}</span>
              {i === idioma && <span aria-hidden="true">✓</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
