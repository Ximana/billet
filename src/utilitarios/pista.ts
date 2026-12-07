/**
 * "Pista" de interface: cookie legível pelo navegador com o mínimo para desenhar o cabeçalho sem esperar
 * pelo servidor (nome, se confirmou o email, se é administrador). NÃO autentica nada: toda a autorização
 * é feita no servidor com o cookie de sessão (httpOnly).
 */
export const COOKIE_PISTA = 'billet_ui';

export interface Pista {
  nome: string;
  emailVerificado: boolean;
  papel: 'UTILIZADOR' | 'ADMIN';
}

const paraBase64Url = (texto: string) => {
  const bytes = new TextEncoder().encode(texto);
  let binario = '';
  bytes.forEach((b) => { binario += String.fromCharCode(b); });
  return btoa(binario).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const deBase64Url = (valor: string) => {
  const b64 = valor.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((valor.length + 3) % 4);
  return new TextDecoder().decode(Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)));
};

export const codificarPista = (p: Pista): string =>
  paraBase64Url(JSON.stringify({ n: p.nome, v: p.emailVerificado ? 1 : 0, a: p.papel === 'ADMIN' ? 1 : 0 }));

export function lerPista(valor: string | null | undefined): Pista | null {
  if (!valor) return null;
  try {
    const o = JSON.parse(deBase64Url(valor)) as { n?: unknown; v?: unknown; a?: unknown };
    if (typeof o.n !== 'string' || !o.n) return null;
    return { nome: o.n.slice(0, 120), emailVerificado: o.v === 1, papel: o.a === 1 ? 'ADMIN' : 'UTILIZADOR' };
  } catch {
    return null;
  }
}

/** Lê um cookie do `document.cookie`. */
export function lerCookie(nome: string): string | null {
  const par = document.cookie.split('; ').find((c) => c.startsWith(`${nome}=`));
  return par ? par.slice(nome.length + 1) : null;
}
