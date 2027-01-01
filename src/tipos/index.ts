export type Formato = 'Presencial' | 'Online' | 'Híbrido';
export type EstadoEvento = 'PENDENTE' | 'PUBLICADO' | 'RECUSADO' | 'ARQUIVADO' | 'CANCELADO';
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

/** Uma sessão do evento: dia, horário, local, formato e categoria próprios (ex.: 3 dias presenciais e 1 online). */
export interface Sessao {
  /** AAAA-MM-DD */
  data: string;
  /** HH:MM */
  horaInicio: string;
  horaFim: string;
  /** Local físico, ou a plataforma/ligação quando a sessão é online. */
  local: string;
  formato: Formato;
  /** Slug da categoria. */
  categoria: string;
  categoriaNome: string;
}

export interface Organizador {
  nome: string;
  email: string;
  contacto: string;
}

/** Evento tal como é entregue ao front-end. `id` é o identificador público (slug). */
export interface Evento {
  /** A última sessão já acabou (hora de Luanda): não aceita compras. */
  terminado: boolean;
  id: string;
  titulo: string;
  local: string;
  /** RESUMO: categoria da primeira sessão. A de cada sessão está em `sessoes[].categoria`. */
  categoria: string;
  /** RESUMO: formato comum a todas as sessões; «Híbrido» se forem diferentes. O de cada sessão está em `sessoes[].formato`. */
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
  /** Máximo por compra deste tipo (carrinhos antigos não o têm). */
  limite?: number;
  eventoId: string;
  tipoId: string;
  quantidade: number;
  titulo: string;
  tipoNome: string;
  preco: number;
  periodo: string;
  /** Datas do evento, para o período seguir o idioma escolhido (carrinhos antigos só têm `periodo`). */
  dataInicio?: string;
  dataFim?: string;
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
  origem: 'COMPRA' | 'OFERTA' | 'PORTA';
  usado: boolean;
  anulado?: boolean;
  podeReembolso?: boolean;
  /** Eventos online: só existe para quem tem um ingresso válido. */
  ligacaoAcesso?: string;
}

// ---------- Publicidade ----------
export type Pacote = 'SITE' | 'SITE_REDES' | 'PREMIUM';
export type EstadoCampanha = 'AGUARDA_PAGAMENTO' | 'EM_ANALISE' | 'ACTIVA' | 'RECUSADA';
export type EstadoInfluenciador = 'PENDENTE' | 'APROVADO' | 'RECUSADO' | 'SUSPENSO';
export type EstadoProposta = 'ABERTA' | 'ACEITE' | 'PAGA' | 'RECUSADA' | 'CANCELADA';
export type ParteNegociacao = 'PUBLICITADOR' | 'INFLUENCIADOR';

/** O que qualquer visitante vê de um evento publicitado. */
export interface Anuncio {
  id: string;
  titulo: string;
  descricao: string;
  local: string;
  formato: Formato;
  categoria: string;
  categoriaNome: string;
  /** AAAA-MM-DD */
  dataInicio: string;
  dataFim: string;
  horario: string;
  /** Ligação externa para comprar ingressos ou saber mais. */
  ligacao?: string;
  imagem: string;
  gradiente: string;
  organizador: string;
  pacote: Pacote;
}

/** Perfil de influenciador visível no catálogo (sem contactos: a negociação passa pela Billet). */
export interface InfluenciadorPublico {
  id: string;
  nomeArtistico: string;
  nicho: string;
  cidade: string;
  descricao: string;
  seguidores: number;
  instagram?: string;
  tiktok?: string;
  youtube?: string;
  facebook?: string;
  cacheBase: number;
  foto?: string;
}

export interface InfluenciadorPerfil extends InfluenciadorPublico {
  estado: EstadoInfluenciador;
  motivoRecusa?: string;
}

export interface MensagemNegociacao {
  id: string;
  autor: ParteNegociacao;
  texto: string;
  valor?: number;
  criadoEm: string;
}

export interface PropostaVista {
  id: string;
  estado: EstadoProposta;
  /** Valor em cima da mesa (Kz). */
  cache: number;
  ultimaOfertaPor: ParteNegociacao;
  comissaoPercentagem: number;
  /** Parte da Billet e parte do influenciador, calculadas sobre `cache`. */
  comissao: number;
  valorInfluenciador: number;
  repassadoEm?: string;
  publicacaoUrl?: string;
  mensagens: MensagemNegociacao[];
  influenciador: Pick<InfluenciadorPublico, 'id' | 'nomeArtistico' | 'nicho' | 'seguidores' | 'foto'>;
  campanha: { id: string; titulo: string; dataInicio: string; local: string };
  /** O utilizador que pede é o publicitador ou o influenciador? */
  eu: ParteNegociacao;
  /** Pode aceitar a oferta actual (só quem NÃO fez a última oferta). */
  podeAceitar: boolean;
}

export interface CampanhaGestao extends Anuncio {
  estado: EstadoCampanha;
  motivoRecusa?: string;
  preco: number;
  activaAte?: string;
  redesIncluidas: number;
  redesPublicadas: number;
  propostas: PropostaVista[];
  criadoEm: string;
}

// ---------- Lugares para evento ----------
export type EstadoEspaco = 'PENDENTE' | 'PUBLICADO' | 'RECUSADO' | 'ARQUIVADO';

export interface Espaco {
  id: string;
  nome: string;
  tipo: string;
  descricao: string;
  provincia: string;
  cidade: string;
  endereco: string;
  capacidade: number;
  /** «A partir de», Kz por dia. Ausente = sob consulta. */
  preco?: number;
  comodidades: string[];
  imagens: string[];
  estado: EstadoEspaco;
  motivoRecusa?: string;
}

/** Contactos do proprietário: só são mostrados a utilizadores com sessão e email confirmado. */
export interface ContactoEspaco { contacto: string; email: string; proprietario: string }
