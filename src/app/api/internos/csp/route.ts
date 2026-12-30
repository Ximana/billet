import { ip } from '@/servidor/http';
import { limitarEmMemoria } from '@/servidor/limitador';

/** Recebe os avisos da Content-Security-Policy em modo «report-only» e escreve-os nos logs. */
export async function POST(req: Request) {
  try {
    limitarEmMemoria(`csp:${ip(req)}`, 20, 60_000);
    const texto = (await req.text()).slice(0, 2000);
    console.warn(JSON.stringify({ tipo: 'csp', relatorio: texto }));
  } catch {
    /* demasiados avisos: ignora */
  }
  return new Response(null, { status: 204 });
}
