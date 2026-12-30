import { NextResponse, type NextRequest } from 'next/server';
import { COOKIE_IDIOMA, eIdioma, IDIOMA_PADRAO, paraIdioma } from '@/i18n/config';

const opcoesCookie = { path: '/', maxAge: 60 * 60 * 24 * 365, sameSite: 'lax' } as const;

/**
 * Cada idioma tem a sua versão em cache (`app/[idioma]`).
 * - `/en/...` e `/pt-PT/...` são endereços próprios (para os motores de busca e para partilhar) e guardam a escolha.
 * - Sem prefixo, o cookie escolhe o idioma; sem cookie é o português de Angola.
 * - `/pt-AO/...` redirecciona para o endereço sem prefixo, que é o canónico.
 */
export function middleware(req: NextRequest) {
  const url = req.nextUrl.clone();
  const prefixo = url.pathname.split('/')[1];

  if (eIdioma(prefixo)) {
    let resposta: NextResponse;
    if (prefixo === IDIOMA_PADRAO) {
      url.pathname = url.pathname.slice(prefixo.length + 1) || '/';
      resposta = NextResponse.redirect(url);
    } else {
      resposta = NextResponse.next();
    }
    resposta.cookies.set(COOKIE_IDIOMA, prefixo, opcoesCookie);
    return resposta;
  }

  url.pathname = `/${paraIdioma(req.cookies.get(COOKIE_IDIOMA)?.value)}${url.pathname === '/' ? '' : url.pathname}`;
  return NextResponse.rewrite(url);
}

/** Exclui a API, os recursos do Next e os ficheiros estáticos. */
export const config = { matcher: ['/((?!api|_next|.*\\..*).*)'] };
