import type { Metadata } from 'next';
import Link from 'next/link';
import { CartaoAnuncio } from '@/componentes/publicidade/CartaoAnuncio';
import { listarAnuncios } from '@/servidor/servicos/campanhas';
import { tradutor } from '@/i18n/traduzir';

export const revalidate = 60;
export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const t = tradutor((await params).idioma);
  return { title: t('Eventos publicitados'), description: t('Eventos divulgados na Billet.') };
}

export default async function PaginaAnuncios({ params }: { params: Promise<{ idioma: string }> }) {
  const { idioma } = await params; const t = tradutor(idioma);
  const anuncios = await listarAnuncios();
  return (
    <section className="contentor">
      <h1 className="titulo-seccao">{t('Eventos publicitados')}</h1>
      <p className="migalhas">{t('Eventos divulgados na Billet. Os ingressos são vendidos pelos próprios organizadores.')}</p>
      {anuncios.length === 0 ? (
        <p className="vazio">{t('Ainda não há eventos publicitados.')}{' '}<Link href="/publicitar">{t('Publicite o seu evento')}</Link></p>
      ) : (
        <div className="grelha-eventos">{anuncios.map((a, i) => <CartaoAnuncio key={a.id} anuncio={a} prioridade={i < 6} />)}</div>
      )}
    </section>
  );
}
