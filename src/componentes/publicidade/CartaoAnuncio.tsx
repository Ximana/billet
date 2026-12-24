'use client';

import Link from 'next/link';
import type { Anuncio } from '@/tipos';
import { CartazEvento } from '@/componentes/eventos/CartazEvento';
import { IconeCalendario, IconePino } from '@/componentes/ui/Icones';
import { formatarPeriodoCurto } from '@/utilitarios/formatar';
import { useIdioma, useT } from '@/i18n/cliente';

/** Cartão de um evento publicitado (igual ao dos eventos, mas com a etiqueta «Publicidade»). */
export function CartaoAnuncio({ anuncio, prioridade = false }: { anuncio: Anuncio; prioridade?: boolean }) {
  const idioma = useIdioma(); const t = useT();
  return (
    <article className="cartao-evento">
      <div className="cartao-evento__imagem">
        <CartazEvento evento={anuncio} prioridade={prioridade} />
        <span className="pub-etiqueta">{t('Publicidade')}</span>
      </div>
      <h3><Link href={`/anuncios/${anuncio.id}`} className="cartao-evento__ligacao">{anuncio.titulo}</Link></h3>
      <p><IconePino width={13} height={13} /> {t(anuncio.local)}</p>
      <p><IconeCalendario width={13} height={13} /> {formatarPeriodoCurto(anuncio.dataInicio, anuncio.dataFim, idioma)} | {t(anuncio.horario)}</p>
    </article>
  );
}
