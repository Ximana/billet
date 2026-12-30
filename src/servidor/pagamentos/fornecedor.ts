import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { ErroAplicacao } from '../erros';
import { fornecedorSimulado } from './simulado';

export type EstadoExterno = 'PENDENTE' | 'CONFIRMADO' | 'FALHADO';

export interface DadosPagamento {
  pagamentoId: string;
  montante: number;
  descricao: string;
}

/**
 * Contrato com o agregador de pagamentos (ex.: EMIS / Multicaixa Express).
 * Para integrar o fornecedor real, criar outra implementação e escolhê-la em `obterFornecedor`.
 */
export interface FornecedorPagamento {
  /** `true` se `consultar` reflecte o que o cliente pagou de facto, mesmo depois de o pagamento ser cancelado ou expirar. */
  reconciliavel: boolean;
  iniciarExpress(dados: DadosPagamento, telemovel: string): Promise<{ referenciaExterna: string }>;
  gerarReferencia(dados: DadosPagamento): Promise<{ referenciaExterna: string; entidade: string; referencia: string }>;
  consultar(referenciaExterna: string, criadoEm: Date): Promise<EstadoExterno>;
}

export function obterFornecedor(): FornecedorPagamento {
  const nome = process.env.PAGAMENTOS_FORNECEDOR ?? 'simulado';
  if (nome === 'simulado') {
    if (process.env.NODE_ENV === 'production' && process.env.PERMITIR_PAGAMENTOS_SIMULADOS !== 'true') {
      throw new ErroAplicacao('Os pagamentos ainda não estão disponíveis.', 503);
    }
    return fornecedorSimulado;
  }
  throw new ErroAplicacao(`Fornecedor de pagamentos «${nome}» não implementado.`, 503);
}

/** Valida a assinatura HMAC-SHA256 (hex) do corpo bruto do webhook. */
export function assinaturaWebhookValida(corpo: string, assinatura: string | null): boolean {
  const segredo = process.env.PAGAMENTOS_SEGREDO_WEBHOOK;
  if (!segredo || !assinatura) return false;
  const esperada = createHmac('sha256', segredo).update(corpo).digest();
  const recebida = Buffer.from(assinatura, 'hex');
  return recebida.length === esperada.length && timingSafeEqual(recebida, esperada);
}
