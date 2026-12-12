import Link from 'next/link';
import type { Anuncio } from '@/tipos';
import { CartazEvento } from '@/componentes/eventos/CartazEvento';
import { IconeCalendario, IconePino } from '@/componentes/ui/Icones';
import { formatarPeriodoCurto } from '@/utilitarios/formatar';

/** Cartão de um evento publicitado (igual ao dos eventos, mas com a etiqueta «Publicidade»). */
export function CartaoAnuncio({ anuncio, prioridade = false }: { anuncio: Anuncio; prioridade?: boolean }) {
  return (
    <article className="cartao-evento">
      <div className="cartao-evento__imagem">
        <CartazEvento evento={anuncio} prioridade={prioridade} />
        <span className="pub-etiqueta">Publicidade</span>
      </div>
      <h3><Link href={`/anuncios/${anuncio.id}`} className="cartao-evento__ligacao">{anuncio.titulo}</Link></h3>
      <p><IconePino width={13} height={13} /> {anuncio.local}</p>
      <p><IconeCalendario width={13} height={13} /> {formatarPeriodoCurto(anuncio.dataInicio, anuncio.dataFim)} | {anuncio.horario}</p>
    </article>
  );
}
