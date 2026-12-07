import { timingSafeEqual } from 'node:crypto';
import { processarFila } from '@/servidor/email';
import { ErroAplicacao } from '@/servidor/erros';
import { json, manipulador } from '@/servidor/http';
import { libertarPedidosExpirados } from '@/servidor/servicos/pedidos';

export const dynamic = 'force-dynamic';

function autorizado(req: Request) {
  const segredo = process.env.CRON_SEGREDO;
  const recebido = req.headers.get('authorization') ?? '';
  const esperado = `Bearer ${segredo}`;
  return !!segredo && recebido.length === esperado.length && timingSafeEqual(Buffer.from(recebido), Buffer.from(esperado));
}

/**
 * Tarefa agendada (executar a cada 1–5 minutos): liberta reservas expiradas e processa a fila de emails.
 * Protegida por `Authorization: Bearer $CRON_SEGREDO`.
 */
const executar = manipulador(async (req) => {
  if (!autorizado(req)) throw new ErroAplicacao('Não autorizado.', 401);
  await libertarPedidosExpirados();
  return json({ emails: await processarFila() });
});

export const GET = executar;
export const POST = executar;
