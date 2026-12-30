import { z } from 'zod';
import { ip, lerJson, manipulador } from '@/servidor/http';
import { limitarEmMemoria } from '@/servidor/limitador';

const esquema = z.object({
  nome: z.enum(['LCP', 'INP', 'CLS', 'FCP', 'TTFB', 'FID']),
  valor: z.number().min(0).max(600_000),
  avaliacao: z.enum(['good', 'needs-improvement', 'poor']),
  caminho: z.string().max(200),
});

/** Regista as métricas em JSON numa linha (fácil de recolher e pesquisar nos logs). */
export const POST = manipulador(async (req) => {
  limitarEmMemoria(`metricas:${ip(req)}`, 60, 60_000);
  const m = esquema.parse(await lerJson(req));
  console.info(JSON.stringify({ tipo: 'web-vital', ...m }));
  return new Response(null, { status: 204 });
});
