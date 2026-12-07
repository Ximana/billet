import type { Metadata } from 'next';
import { ListaFavoritos } from '@/componentes/eventos/ListaFavoritos';

export const metadata: Metadata = { title: 'Favoritos' };

export default function PaginaFavoritos() {
  return (
    <section className="contentor">
      <h1 className="titulo-seccao">Os meus favoritos</h1>
      <ListaFavoritos />
    </section>
  );
}
