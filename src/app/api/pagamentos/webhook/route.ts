import { ErroAplicacao } from '@/servidor/erros';
import { json, manipulador } from '@/servidor/http';
import { assinaturaWebhookValida } from '@/servidor/pagamentos/fornecedor';
import { aplicarWebhook } from '@/servidor/servicos/pagamentos';
import { esquemaWebhook } from '@/servidor/validacao/esquemas';

/** Chamado pelo fornecedor de pagamentos. Corpo JSON + cabeçalho `x-assinatura` (HMAC-SHA256 hex do corpo). */
export const POST = manipulador(async (req) => {
  const corpo = await req.text();
  if (!assinaturaWebhookValida(corpo, req.headers.get('x-assinatura'))) throw new ErroAplicacao('Assinatura inválida.', 401);
  let bruto: unknown;
  try {
    bruto = JSON.parse(corpo);
  } catch {
    throw new ErroAplicacao('Corpo inválido.', 400);
  }
  const { referenciaExterna, estado } = esquemaWebhook.parse(bruto);
  await aplicarWebhook(referenciaExterna, estado);
  return json({ ok: true });
});
