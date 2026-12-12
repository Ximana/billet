import type { Metadata } from 'next';
import Link from 'next/link';
import { CartaoAnuncio } from '@/componentes/publicidade/CartaoAnuncio';
import { listarAnuncios } from '@/servidor/servicos/campanhas';

export const revalidate = 60;
export const metadata: Metadata = { title: 'Eventos publicitados', description: 'Eventos divulgados na Billet.' };

export default async function PaginaAnuncios() {
  const anuncios = await listarAnuncios();
  return (
    <section className="contentor">
      <h1 className="titulo-seccao">Eventos publicitados</h1>
      <p className="migalhas">Eventos divulgados na Billet. Os ingressos são vendidos pelos próprios organizadores.</p>
      {anuncios.length === 0 ? (
        <p className="vazio">Ainda não há eventos publicitados. <Link href="/publicitar">Publicite o seu evento</Link></p>
      ) : (
        <div className="grelha-eventos">{anuncios.map((a, i) => <CartaoAnuncio key={a.id} anuncio={a} prioridade={i < 6} />)}</div>
      )}
    </section>
  );
}
