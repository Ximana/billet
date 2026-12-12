export interface SessaoRelatorio { data: string; horaInicio: string; horaFim: string; local: string; formato?: string; categoria?: string }

/** Dados já calculados de um relatório de vendas. Os geradores (PDF, Excel, CSV) só formatam. */
export interface DadosRelatorio {
  evento: string;
  organizacao: string;
  sessoes: SessaoRelatorio[];
  /** Início e fim do período de venda, em texto já formatado: «2027 – 01 – 01  00:00:00». */
  periodoVenda: { de: string; ate: string };
  tipos: { nome: string; preco: number; ingressos: number; pessoas: number; total: number }[];
  totais: { ingressos: number; pessoas: number; total: number };
  pagamentos: { referencia: number; multicaixaExpress: number; oferta: number; efectivo: number };
  /** «27 – 02 – 2027» e «17:37:40» */
  geradoEm: { data: string; hora: string };
}
