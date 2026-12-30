import { timingSafeEqual } from 'node:crypto';
import { processarFila } from '@/servidor/email';
import { ErroAplicacao } from '@/servidor/erros';
import { json, manipulador } from '@/servidor/http';
import { registarManutencao } from '@/servidor/saude';
import { limparLimites } from '@/servidor/limitador';
import { libertarPedidosExpirados } from '@/servidor/servicos/pedidos';
import { reconciliarPagamentos } from '@/servidor/servicos/reconciliacao';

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
  const reconciliados = await reconciliarPagamentos().catch((e) => { console.error('[manutencao] reconciliação', e); return 0; });
  await libertarPedidosExpirados();
  await limparLimites();
  const emails = await processarFila();
  await registarManutencao();
  return json({ reconciliados, emails });
});

export const GET = executar;
export const POST = executar;
