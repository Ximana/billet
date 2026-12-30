import 'server-only';
import { randomInt, randomUUID } from 'node:crypto';
import type { FornecedorPagamento } from './fornecedor';

const ESPERA_EXPRESS_MS = 8_000;
const ESPERA_REFERENCIA_MS = 20_000;

/**
 * Fornecedor de demonstração: o pagamento Express confirma após 8 s e a referência após 20 s.
 * Números terminados em 0000 simulam um pagamento recusado.
 */
export const fornecedorSimulado: FornecedorPagamento = {
  // O simulado «confirma» pelo tempo decorrido: reconciliar pagamentos abandonados inventaria compras.
  reconciliavel: false,
  async iniciarExpress(_dados, telemovel) {
    const falha = telemovel.endsWith('0000') ? 'FALHA' : 'OK';
    return { referenciaExterna: `SIM-EXP-${falha}-${randomUUID()}` };
  },
  async gerarReferencia() {
    return {
      referenciaExterna: `SIM-REF-OK-${randomUUID()}`,
      entidade: '11223',
      referencia: String(randomInt(100000000, 999999999)),
    };
  },
  async consultar(referenciaExterna, criadoEm) {
    const decorrido = Date.now() - criadoEm.getTime();
    if (referenciaExterna.startsWith('SIM-EXP-FALHA')) return decorrido > 3_000 ? 'FALHADO' : 'PENDENTE';
    const espera = referenciaExterna.startsWith('SIM-EXP') ? ESPERA_EXPRESS_MS : ESPERA_REFERENCIA_MS;
    return decorrido >= espera ? 'CONFIRMADO' : 'PENDENTE';
  },
};
