import 'server-only';
import { bd } from '../bd';
import { obterFornecedor, type EstadoExterno } from '../pagamentos/fornecedor';
import { aplicarEstadoExterno } from './pagamentos';
import { aplicarEstadoExternoPublicidade } from './pagamentosPublicidade';

const DIAS = 7;
const LOTE = 50;

/**
 * Pergunta ao fornecedor pelos pagamentos por confirmar (incluindo cancelados e expirados) e aplica os que
 * afinal foram pagos, caso o webhook se tenha perdido. Corre na tarefa agendada, em lotes rotativos.
 */
export async function reconciliarPagamentos(agora = new Date()) {
  const fornecedor = obterFornecedor();
  if (!fornecedor.reconciliavel) return 0;
  const where = {
    estado: { in: ['PENDENTE', 'CANCELADO', 'EXPIRADO'] as ('PENDENTE' | 'CANCELADO' | 'EXPIRADO')[] },
    referenciaExterna: { not: null },
    criadoEm: { gt: new Date(agora.getTime() - DIAS * 86_400_000) },
  };
  let confirmados = 0;
  const tratar = async (
    modelo: { count: () => Promise<number>; listar: (skip: number) => Promise<{ id: string; referenciaExterna: string | null; criadoEm: Date }[]> },
    aplicar: (id: string, estado: EstadoExterno) => Promise<void>,
  ) => {
    const total = await modelo.count();
    // Sem guardar estado: cada execução (minuto) avança para o lote seguinte.
    const skip = total > LOTE ? (Math.floor(agora.getTime() / 60_000) % Math.ceil(total / LOTE)) * LOTE : 0;
    for (const p of await modelo.listar(skip)) {
      try {
        const estado = await fornecedor.consultar(p.referenciaExterna!, p.criadoEm);
        if (estado !== 'CONFIRMADO') continue;
        await aplicar(p.id, estado);
        confirmados++;
      } catch (e) {
        console.error('[reconciliacao]', p.id, e);
      }
    }
  };
  await tratar(
    { count: () => bd.pagamento.count({ where }), listar: (skip) => bd.pagamento.findMany({ where, orderBy: { criadoEm: 'asc' }, skip, take: LOTE }) },
    aplicarEstadoExterno,
  );
  await tratar(
    { count: () => bd.pagamentoPublicidade.count({ where }), listar: (skip) => bd.pagamentoPublicidade.findMany({ where, orderBy: { criadoEm: 'asc' }, skip, take: LOTE }) },
    aplicarEstadoExternoPublicidade,
  );
  return confirmados;
}
