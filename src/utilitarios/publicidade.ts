/** Regras e textos do serviço «Publicitar» partilhados entre servidor e interface. */
import type { EstadoCampanha, EstadoInfluenciador, EstadoProposta, Pacote } from '@/tipos';

export interface DefinicaoPacote {
  id: Pacote;
  nome: string;
  /** Preço em Kz. Altere aqui para mudar a tabela de preços. */
  preco: number;
  /** Dias em que o anúncio fica visível no site. */
  dias: number;
  /** Publicações incluídas nas redes sociais da Billet. */
  publicacoesRedes: number;
  /** Aparece também na página inicial. */
  paginaInicial: boolean;
  descricao: string;
}

export const PACOTES: DefinicaoPacote[] = [
  { id: 'SITE', nome: 'Site', preco: 25_000, dias: 7, publicacoesRedes: 0, paginaInicial: false, descricao: 'O seu evento na secção «Eventos publicitados» do site durante 7 dias.' },
  { id: 'SITE_REDES', nome: 'Site + Redes', preco: 60_000, dias: 15, publicacoesRedes: 3, paginaInicial: false, descricao: 'Site durante 15 dias e 3 publicações nas redes sociais da Billet.' },
  { id: 'PREMIUM', nome: 'Premium', preco: 120_000, dias: 30, publicacoesRedes: 8, paginaInicial: true, descricao: 'Site durante 30 dias, destaque na página inicial e 8 publicações nas redes sociais.' },
];

export const obterPacote = (id: Pacote): DefinicaoPacote => PACOTES.find((p) => p.id === id)!;

/** Percentagem que a Billet retém do cachê acordado com o influenciador. */
export const COMISSAO_PERCENTAGEM = 15;
export const MAX_INFLUENCIADORES_POR_CAMPANHA = 5;
export const CACHE_MINIMO = 5_000;
export const CACHE_MAXIMO = 50_000_000;

/** Repartição de um cachê: o publicitador paga `cache`; a Billet fica com a comissão e o influenciador recebe o resto. */
export function repartirCache(cache: number, percentagem = COMISSAO_PERCENTAGEM) {
  const comissao = Math.round((cache * percentagem) / 100);
  return { comissao, influenciador: cache - comissao };
}

export const ROTULO_CAMPANHA: Record<EstadoCampanha, string> = {
  AGUARDA_PAGAMENTO: 'A aguardar pagamento', EM_ANALISE: 'Em análise', ACTIVA: 'Activa', RECUSADA: 'Recusada',
};
export const ROTULO_INFLUENCIADOR: Record<EstadoInfluenciador, string> = {
  PENDENTE: 'Em análise', APROVADO: 'Aprovado', RECUSADO: 'Recusado', SUSPENSO: 'Suspenso',
};
export const ROTULO_PROPOSTA: Record<EstadoProposta, string> = {
  ABERTA: 'Em negociação', ACEITE: 'Aceite — a aguardar pagamento', PAGA: 'Paga', RECUSADA: 'Recusada', CANCELADA: 'Cancelada',
};

/** Normaliza um perfil de rede social: aceita «@nome» ou o URL e devolve só o nome. */
export function limparPerfil(v: string | undefined | null): string | null {
  const t = (v ?? '').trim().replace(/^https?:\/\/[^/]+\//i, '').replace(/^@/, '').replace(/\/+$/, '');
  return t || null;
}
