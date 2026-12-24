'use client';

import Link from 'next/link';
import type { EventoResumo } from '@/tipos';
import { formatarPeriodoCurto } from '@/utilitarios/formatar';
import { IconeCalendario, IconePino, IconeSeta } from '@/componentes/ui/Icones';
import { CartazEvento } from './CartazEvento';
import { BotaoFavorito } from './BotaoFavorito';
import { useIdioma, useT } from '@/i18n/cliente';

export function CartaoEvento({ evento, prioridade = false }: { evento: EventoResumo; prioridade?: boolean }) {
  const idioma = useIdioma(); const t = useT();
  return (
    <article className="cartao-evento">
      <div className="cartao-evento__imagem">
        <CartazEvento evento={evento} prioridade={prioridade} />
        <span className="cartao-evento__comprar" aria-hidden="true">{t('Comprar ingresso')}{' '}<IconeSeta width="1.1em" height="1.1em" strokeWidth={3} /></span>
        <BotaoFavorito eventoId={evento.id} titulo={evento.titulo} />
      </div>
      {/* A ligação do título estende-se a todo o cartão (ver .cartao-evento__ligacao); o coração fica por cima. */}
      <h3><Link href={`/evento/${evento.id}`} className="cartao-evento__ligacao">{evento.titulo}</Link></h3>
      <p><IconePino width={13} height={13} /> {t(evento.local)}</p>
      <p>
        <IconeCalendario width={13} height={13} /> {formatarPeriodoCurto(evento.dataInicio, evento.dataFim, idioma)} | {t(evento.horario)}
      </p>
    </article>
  );
}
