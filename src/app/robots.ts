import type { MetadataRoute } from 'next';
import { IDIOMAS } from '@/i18n/config';
import { noIdioma } from '@/i18n/enderecos';
import { urlSite } from '@/utilitarios/seo';

/** Áreas privadas ou sem interesse para pesquisa. */
const PRIVADO = ['/administracao', '/conta', '/meus-ingressos', '/bilhete/', '/pagamento', '/carrinho', '/favoritos', '/pesquisa', '/vender/gerir', '/publicitar/campanhas', '/publicitar/pagamento', '/lugares/meus', '/redefinir-palavra-passe', '/verificar-email', '/confirmar-email'];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/api/', ...IDIOMAS.flatMap((i) => PRIVADO.map((p) => noIdioma(i, p)))] },
    sitemap: `${urlSite()}/sitemap.xml`,
  };
}
