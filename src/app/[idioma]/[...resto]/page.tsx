import { notFound } from 'next/navigation';

/** Endereços inexistentes mostram a página 404 do site no idioma escolhido. */
export default function Desconhecida() {
  notFound();
}
