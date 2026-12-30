import 'server-only';

const inteiro = (valor: string | undefined, omissao: number, min: number, max: number) => {
  const n = Number(valor);
  return valor?.trim() && Number.isInteger(n) && n >= min && n <= max ? n : omissao;
};

/** Comissão da Billet sobre a venda de ingressos (%). */
export const comissaoIngressos = () => inteiro(process.env.COMISSAO_INGRESSOS_PERCENTAGEM, 10, 0, 50);

/** Minutos que os lugares ficam reservados (e o pagamento válido), por método. */
export const prazoExpressMinutos = () => inteiro(process.env.PAGAMENTOS_PRAZO_EXPRESS_MIN, 10, 5, 60);
export const prazoReferenciaMinutos = () => inteiro(process.env.PAGAMENTOS_PRAZO_REFERENCIA_MIN, 60, 10, 4320);
