/**
 * Utilitários para URLs do Cloudinary (isomórficos: servidor e navegador).
 *
 * Guardamos na base de dados o `secure_url` devolvido no carregamento. Na entrega, inserimos as transformações
 * (formato e qualidade automáticos, largura certa, recorte inteligente) e o Cloudinary serve a versão mais leve
 * que o navegador suporta (AVIF/WebP), a partir da CDN mais próxima, sem gastar CPU no nosso servidor.
 */

const PADRAO = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/(image|video)\/upload\/)(?:(v\d+)\/)?(.+)$/;
const EXTENSAO = /\.[a-z0-9]{2,5}$/i;

export type TipoRecurso = 'image' | 'video';

export interface OpcoesUrl {
  /** Largura pretendida em píxeis (nunca amplia além do original). */
  largura: number;
  /** Proporção fixa, ex.: `3:4`. Recorta com gravidade automática (foca no conteúdo). Sem ela, só reduz. */
  proporcao?: string;
  qualidade?: 'auto' | 'auto:good' | 'auto:eco' | 'auto:low';
}

export const eUrlCloudinary = (url: string): boolean => PADRAO.test(url);

/** URL otimizado para entrega. Devolve o URL tal como está se não for do Cloudinary (ficheiros antigos, `public/`). */
export function urlOtimizado(url: string, { largura, proporcao, qualidade = 'auto' }: OpcoesUrl): string {
  const m = PADRAO.exec(url);
  if (!m) return url;
  const [, base, , versao, resto] = m;
  const w = Math.max(1, Math.round(largura));
  const transformacao = [
    proporcao ? 'c_lfill' : 'c_limit', // «l» = limit: nunca amplia
    proporcao && `ar_${proporcao}`,
    `w_${w}`,
    proporcao && 'g_auto',
    'f_auto', // sem extensão no URL, para o formato ser escolhido pelo navegador
    `q_${qualidade}`,
  ].filter(Boolean).join(',');
  return `${base}${transformacao}/${versao ? `${versao}/` : ''}${resto.replace(EXTENSAO, '')}`;
}

/** Identificador público e tipo do recurso, necessários para o apagar no Cloudinary. */
export function descreverUrlCloudinary(url: string): { id: string; tipo: TipoRecurso } | null {
  const m = PADRAO.exec(url);
  if (!m) return null;
  return { id: m[4].replace(EXTENSAO, ''), tipo: m[2] as TipoRecurso };
}
