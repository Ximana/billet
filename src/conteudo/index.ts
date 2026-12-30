import 'server-only';
import { paraIdioma } from '@/i18n/config';
import { paraPortugal } from '@/i18n/portugal';
import { comissaoIngressos, prazoExpressMinutos, prazoReferenciaMinutos } from '@/servidor/pagamentos/config';
import { COMISSAO_PERCENTAGEM } from '@/utilitarios/publicidade';
import { en } from './en';
import { pt } from './pt';
import { DOCUMENTOS, type Conteudo, type Documento } from './tipos';

export { DOCUMENTOS };
export const eDocumento = (v: string): v is Documento => (DOCUMENTOS as readonly string[]).includes(v);

/** Aplica as regras de português de Portugal a todos os textos. */
const adaptar = <T>(x: T): T =>
  typeof x === 'string' ? (paraPortugal(x) as T)
    : Array.isArray(x) ? (x.map(adaptar) as T)
      : (Object.fromEntries(Object.entries(x as object).map(([k, v]) => [k, adaptar(v)])) as T);

function conteudo(idioma: string): Conteudo {
  const i = paraIdioma(idioma);
  // Os valores vêm da configuração, para o texto não divergir do que o sistema faz.
  const v = { comissao: comissaoIngressos(), comissaoCache: COMISSAO_PERCENTAGEM, express: prazoExpressMinutos(), referencia: prazoReferenciaMinutos() };
  return i === 'en' ? en(v) : i === 'pt-PT' ? adaptar(pt(v)) : pt(v);
}

export const documentoLegal = (idioma: string, documento: Documento) => conteudo(idioma).documentos[documento];
export const perguntas = (idioma: string) => conteudo(idioma).perguntas;
