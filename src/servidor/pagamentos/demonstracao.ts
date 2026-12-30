import 'server-only';

/** Site publicado com pagamentos simulados: os visitantes têm de o saber. */
export const emDemonstracao = () =>
  process.env.NODE_ENV === 'production' &&
  (process.env.PAGAMENTOS_FORNECEDOR ?? 'simulado') === 'simulado' &&
  process.env.PERMITIR_PAGAMENTOS_SIMULADOS === 'true';
