import { revalidateTag } from 'next/cache';

export const TAG_EVENTOS = 'eventos';
export const TAG_CATEGORIAS = 'categorias';
export const tagEvento = (slug: string) => `evento:${slug}`;

function revalidar(...tags: string[]) {
  try {
    for (const t of tags) revalidateTag(t);
  } catch {
    // Fora de um pedido do Next (scripts, testes): não há cache para invalidar.
  }
}

/** A disponibilidade de um evento mudou (reserva, venda, oferta, expiração): refresca só a página desse evento. */
export const invalidarEvento = (slug: string) => revalidar(tagEvento(slug));

/** Um evento foi publicado, arquivado ou teve as vendas abertas/fechadas: refresca listas, categorias e a sua página. */
export const invalidarCatalogo = (slug: string) => revalidar(TAG_EVENTOS, TAG_CATEGORIAS, tagEvento(slug));
