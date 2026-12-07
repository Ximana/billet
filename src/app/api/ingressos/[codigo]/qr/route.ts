import { exigirUtilizador } from '@/servidor/autenticacao/sessao';
import { manipulador } from '@/servidor/http';
import { obterQrSvg } from '@/servidor/servicos/ingressos';

/** QR do ingresso (SVG). Só o dono o obtém; o código nunca muda, por isso o navegador guarda-o para sempre. */
export const GET = manipulador<{ codigo: string }>(async (_req, { codigo }) => {
  const utilizador = await exigirUtilizador();
  const svg = await obterQrSvg(utilizador.id, codigo);
  return new Response(svg, {
    headers: {
      'Content-Type': 'image/svg+xml',
      'Cache-Control': 'private, max-age=31536000, immutable',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'",
    },
  });
});
