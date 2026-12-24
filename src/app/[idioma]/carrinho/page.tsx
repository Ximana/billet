import type { Metadata } from 'next';
import { ListaCarrinho } from '@/componentes/carrinho/ListaCarrinho';
import { tradutor } from '@/i18n/traduzir';

export async function generateMetadata({ params }: { params: Promise<{ idioma: string }> }): Promise<Metadata> {
  const t = tradutor((await params).idioma);
  return { title: t('Meu Carrinho') };
}

export default async function PaginaCarrinho({ params }: { params: Promise<{ idioma: string }> }) {
  const { idioma } = await params; const t = tradutor(idioma);
  return (
    <section className="contentor">
      <h1 className="titulo-pilula">{t('MEU CARRINHO')}</h1>
      <ListaCarrinho />
    </section>
  );
}
