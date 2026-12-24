import { NextResponse, type NextRequest } from 'next/server';
import { COOKIE_IDIOMA, eIdioma, paraIdioma } from '@/i18n/config';

/**
 * Cada idioma tem a sua versão em cache (`app/[idioma]`), mas o endereço visível não muda:
 * o cookie escolhe a versão. Uma ligação com prefixo (ex.: /en/sobre) fixa o idioma e redirecciona.
 */
export function middleware(req: NextRequest) {
  const url = req.nextUrl.clone();
  const prefixo = url.pathname.split('/')[1];

  if (eIdioma(prefixo)) {
    url.pathname = url.pathname.slice(prefixo.length + 1) || '/';
    const resposta = NextResponse.redirect(url);
    resposta.cookies.set(COOKIE_IDIOMA, prefixo, { path: '/', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' });
    return resposta;
  }

  url.pathname = `/${paraIdioma(req.cookies.get(COOKIE_IDIOMA)?.value)}${url.pathname === '/' ? '' : url.pathname}`;
  return NextResponse.rewrite(url);
}

/** Exclui a API, os recursos do Next e os ficheiros estáticos. */
export const config = { matcher: ['/((?!api|_next|.*\\..*).*)'] };
