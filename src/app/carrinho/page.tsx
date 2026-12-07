import type { Metadata } from 'next';
import { ListaCarrinho } from '@/componentes/carrinho/ListaCarrinho';

export const metadata: Metadata = { title: 'Meu Carrinho' };

export default function PaginaCarrinho() {
  return (
    <section className="contentor">
      <h1 className="titulo-pilula">MEU CARRINHO</h1>
      <ListaCarrinho />
    </section>
  );
}
