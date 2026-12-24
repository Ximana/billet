import type { Metadata } from 'next';
import { ListaFavoritos } from '@/componentes/eventos/ListaFavoritos';
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const t = tradutor((await params).idioma);
  return { title: t('Favoritos') };
}

export default async function PaginaFavoritos({ params }: { params: Promise<{ idioma: string }> }) {
  const { idioma } = await params; const t = tradutor(idioma);
  return (
    <section className="contentor">
      <h1 className="titulo-seccao">{t('Os meus favoritos')}</h1>
      <ListaFavoritos />
    </section>
  );
}
