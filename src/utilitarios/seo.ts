import type { Metadata } from 'next';
import { linguas, noIdioma } from '@/i18n/enderecos';

export const urlSite = () => (process.env.APP_URL || 'http://localhost:3000').replace(/\/$/, '');

/** Endereço canónico, versões por idioma e cartão de partilha (WhatsApp, Facebook…) de uma página pública. */
export function seo(idioma: string, caminho: string, p: { titulo: string; descricao?: string; imagem?: string | null }): Metadata {
  const url = noIdioma(idioma, caminho);
  const imagem = p.imagem || '/og.png';
  const descricao = p.descricao?.replace(/\s+/g, ' ').slice(0, 160);
  return {
    title: p.titulo,
    ...(descricao && { description: descricao }),
    alternates: { canonical: url, languages: linguas(caminho) },
    openGraph: { type: 'website', siteName: 'Billet', locale: idioma.replace('-', '_'), url, title: p.titulo, ...(descricao && { description: descricao }), images: [imagem] },
    twitter: { card: 'summary_large_image', title: p.titulo, images: [imagem] },
  };
}
