import 'server-only';
import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import { listarCategorias, obterCategoria } from '../servicos/categorias';
import { listarDestaques, listarResumos, obterEventoPublicado, type FiltroResumos } from '../servicos/eventos';
import { TAG_CATEGORIAS, TAG_EVENTOS, tagEvento } from './invalidar';

/**
 * Leituras públicas com cache em dois níveis:
 *  - `unstable_cache`: partilhada entre pedidos (evita ir à base de dados em cada visita), com TTL e etiquetas;
 *  - `cache()` do React: evita repetir a mesma leitura dentro do mesmo pedido (ex.: metadados + página).
 * A invalidação imediata faz-se com as funções de `./invalidar` quando os dados mudam.
 */
export const categoriasEmCache = cache((termo: string = '') =>
  unstable_cache(() => listarCategorias(termo), ['categorias', termo], { tags: [TAG_CATEGORIAS], revalidate: 300 })());

export const categoriaEmCache = cache((slug: string) =>
  unstable_cache(() => obterCategoria(slug), ['categoria', slug], { tags: [TAG_CATEGORIAS], revalidate: 300 })());

export const destaquesEmCache = cache(() =>
  unstable_cache(() => listarDestaques(6), ['destaques'], { tags: [TAG_EVENTOS], revalidate: 60 })());

export function resumosEmCache(filtro: FiltroResumos) {
  // Pesquisas muito longas não vale a pena guardar (cada uma seria uma entrada própria).
  if ((filtro.termo?.length ?? 0) > 60) return listarResumos(filtro);
  const chave = JSON.stringify([filtro.categoria ?? '', filtro.termo ?? '', filtro.pagina ?? 1, filtro.porPagina ?? 24, !!filtro.destaque, !!filtro.futuros]);
  return unstable_cache(() => listarResumos(filtro), ['resumos', chave], { tags: [TAG_EVENTOS], revalidate: 60 })();
}

export const eventoEmCache = cache((slug: string) =>
  unstable_cache(() => obterEventoPublicado(slug), ['evento', slug], { tags: [tagEvento(slug)], revalidate: 60 })());
