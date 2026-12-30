import type { MetadataRoute } from 'next';
import { DOCUMENTOS } from '@/conteudo/tipos';
import { linguas, noIdioma } from '@/i18n/enderecos';
import { IDIOMAS } from '@/i18n/config';
import { listarEnderecosPublicos } from '@/servidor/servicos/sitemap';
import { urlSite } from '@/utilitarios/seo';

// Lê a base de dados a cada pedido: assim o build não depende dela.
export const dynamic = 'force-dynamic';

const FIXAS = ['/', '/sobre', '/categorias', '/destaques', '/proximos', '/anuncios', '/lugares', '/publicitar', '/publicitar/influenciadores', '/vender', '/contacto', '/perguntas-frequentes', ...DOCUMENTOS.map((d) => `/legal/${d}`)];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = urlSite();
  const dinamicas = await listarEnderecosPublicos();
  return [...FIXAS.map((caminho) => ({ caminho, alterado: undefined })), ...dinamicas].flatMap(({ caminho, alterado }) =>
    IDIOMAS.map((i) => ({ url: base + noIdioma(i, caminho), ...(alterado && { lastModified: alterado }), alternates: { languages: linguas(caminho, base) } })),
  );
}
