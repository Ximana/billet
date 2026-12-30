import 'server-only';
import { NextResponse } from 'next/server';
import { ZodError } from 'zod';
import { idiomaDoPedido } from '@/i18n/servidor';
import { traduzirFrase } from '@/i18n/traduzir';
import { alertar } from './alertas';
import { ErroAplicacao, proibido } from './erros';

export const json = (dados: unknown, estado = 200, cabecalhos?: HeadersInit) => NextResponse.json(dados, { status: estado, headers: cabecalhos });

/** Cabeçalhos para respostas públicas partilhadas por CDN/navegador (revalidação em segundo plano). */
export const CACHE_PUBLICA = { 'Cache-Control': 'public, s-maxage=60, stale-while-revalidate=300' } as const;

/** Mutações feitas por navegadores só são aceites se a origem for o próprio site (defesa em profundidade contra CSRF). */
function verificarOrigem(req: Request) {
  const origem = req.headers.get('origin');
  if (!origem) return;
  const anfitriao = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  if (new URL(origem).host !== anfitriao) throw proibido('Origem do pedido não autorizada.');
}

export const ip = (req: Request) => req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'local';

type Contexto<P> = { params: Promise<P> };

/** Envolve um handler: valida a origem, resolve params e converte erros em respostas JSON `{ erro, campos? }`. */
export function manipulador<P = object>(fn: (req: Request, params: P) => Promise<Response>) {
  return async (req: Request, ctx: Contexto<P>): Promise<Response> => {
    // As mensagens são escritas em português de Angola no código e traduzidas aqui, à saída.
    const falha = (mensagem: string, estado: number, campos?: Record<string, string>) => {
      const idioma = idiomaDoPedido(req);
      const traduzidos = campos && Object.fromEntries(Object.entries(campos).map(([c, m]) => [c, traduzirFrase(idioma, m)]));
      return json({ erro: traduzirFrase(idioma, mensagem), campos: traduzidos }, estado);
    };
    try {
      if (!['GET', 'HEAD'].includes(req.method)) verificarOrigem(req);
      return await fn(req, await ctx.params);
    } catch (e) {
      if (e instanceof ZodError) {
        const campos: Record<string, string> = {};
        for (const p of e.issues) campos[String(p.path[0] ?? 'geral')] ??= p.message;
        return falha(Object.values(campos)[0] ?? 'Dados inválidos.', 422, campos);
      }
      if (e instanceof ErroAplicacao) return falha(e.message, e.estado, e.campos);
      console.error('[api]', e);
      await alertar(new URL(req.url).pathname, e);
      return falha('Ocorreu um erro inesperado. Tente novamente.', 500);
    }
  };
}

export async function lerJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    throw new ErroAplicacao('Corpo do pedido inválido.', 400);
  }
}

/** Lê um pedido multipart com o campo `dados` (JSON) e vários ficheiros no campo indicado. */
export async function lerDadosMultipart(req: Request, campoFicheiros: string): Promise<{ dados: unknown; ficheiros: File[] }> {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    throw new ErroAplicacao('Corpo do pedido inválido.', 400);
  }
  let dados: unknown;
  try {
    dados = JSON.parse(String(form.get('dados') ?? ''));
  } catch {
    throw new ErroAplicacao('Dados inválidos.', 400);
  }
  const ficheiros = form.getAll(campoFicheiros).filter((f): f is File => f instanceof File && f.size > 0);
  return { dados, ficheiros };
}
