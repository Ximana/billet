export type Formato = 'Presencial' | 'Online' | 'Híbrido';
export type EstadoEvento = 'PENDENTE' | 'PUBLICADO' | 'RECUSADO' | 'ARQUIVADO';
export type MetodoPagamento = 'MULTICAIXA_EXPRESS' | 'REFERENCIA';
export type EstadoPagamento = 'PENDENTE' | 'CONFIRMADO' | 'FALHADO' | 'EXPIRADO' | 'CANCELADO';

export interface TipoIngresso {
  id: string;
  nome: string;
  /** Texto livre mostrado ao comprador (ex.: zona, o que inclui). */
  descricao?: string;
  /** Máximo por compra. */
  limiteCompra: number;
  preco: number;
  lugares: number;
  vendidos: number;
  oferecidos: number;
  /** Lugares ainda livres (já desconta vendidos, oferecidos e reservas em curso). */
  disponiveis: number;
}

/** Uma sessão do evento: dia, horário e local próprios (eventos de vários dias ou em vários sítios). */
export interface Sessao {
  /** AAAA-MM-DD */
  data: string;
  /** HH:MM */
  horaInicio: string;
  horaFim: string;
  local: string;
}

export interface Organizador {
  nome: string;
  email: string;
  contacto: string;
}

/** Evento tal como é entregue ao front-end. `id` é o identificador público (slug). */
export interface Evento {
  id: string;
  titulo: string;
  local: string;
  categoria: string;
  formato: Formato;
  /** Datas no formato AAAA-MM-DD. */
  dataInicio: string;
  dataFim?: string;
  horario: string;
  /** Todas as sessões, por ordem cronológica. `local`, `dataInicio`, `dataFim` e `horario` são o resumo delas. */
  sessoes: Sessao[];
  descricao: string;
  organizador: Organizador;
  categoriaNome: string;
  ingressos: TipoIngresso[];
  palavrasChave: string[];
  gradiente: string;
  imagem?: string;
  estado: EstadoEvento;
  motivoRecusa?: string;
  vendasEncerradas: boolean;
}

/** Versão leve do evento para listas e cartões (sem descrição, organizador nem tipos de ingresso). */
export interface EventoResumo {
  id: string;
  titulo: string;
  local: string;
  dataInicio: string;
  dataFim?: string;
  horario: string;
  gradiente: string;
  imagem?: string;
}

export interface Pagina<T> {
  itens: T[];
  total: number;
  pagina: number;
  porPagina: number;
  paginas: number;
}

export interface Categoria {
  slug: string;
  nome: string;
  total: number;
  gradiente: string;
}

/** Item do carrinho (guarda uma cópia dos dados para mostrar sem pedir ao servidor; o preço real é sempre recalculado no servidor). */
export interface ItemCarrinho {
  eventoId: string;
  tipoId: string;
  quantidade: number;
  titulo: string;
  tipoNome: string;
  preco: number;
  periodo: string;
  local: string;
}

export interface Utilizador {
  id: string;
  nome: string;
  email: string;
  contacto?: string;
  papel: 'UTILIZADOR' | 'ADMIN';
  emailVerificado: boolean;
}

export interface Pagamento {
  id: string;
  metodo: MetodoPagamento;
  estado: EstadoPagamento;
  montante: number;
  expiraEm: string;
  entidade?: string;
  referencia?: string;
}

export interface Ingresso {
  codigo: string;
  eventoId: string;
  titulo: string;
  local: string;
  dataInicio: string;
  dataFim?: string;
  horario: string;
  tipoNome: string;
  origem: 'COMPRA' | 'OFERTA';
  usado: boolean;
}
