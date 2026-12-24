'use client';

import Link from 'next/link';
import { intervaloPaginas } from '@/utilitarios/paginacao';
import { useT } from '@/i18n/cliente';

interface Props {
  pagina: number;
  paginas: number;
  caminho: string;
  /** Outros parâmetros a manter na ligação (ex.: a pesquisa). */
  params?: Record<string, string | undefined>;
}

/** Paginação por ligações normais: funciona sem JavaScript e cada página pode ficar em cache. */
export function Paginacao({ pagina, paginas, caminho, params = {} }: Props) {
  const t = useT();
  if (paginas <= 1) return null;
  const href = (n: number) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) if (v) q.set(k, v);
    if (n > 1) q.set('pagina', String(n));
    const s = q.toString();
    return s ? `${caminho}?${s}` : caminho;
  };
  return (
    <nav className="paginacao" aria-label={t('Paginação')}>
      {pagina > 1 && <Link href={href(pagina - 1)} rel="prev">{t('‹ Anterior')}</Link>}
      {intervaloPaginas(pagina, paginas).map((n) =>
        n === pagina
          ? <span key={n} className="activa" aria-current="page">{n}</span>
          : <Link key={n} href={href(n)}>{n}</Link>)}
      {pagina < paginas && <Link href={href(pagina + 1)} rel="next">{t('Seguinte ›')}</Link>}
    </nav>
  );
}
