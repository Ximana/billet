import type { Evento, TipoIngresso } from '@/tipos';

export const lugaresDisponiveis = (t: TipoIngresso) => t.disponiveis;

export function intervaloPrecos(evento: Evento): { minimo: number; maximo: number } {
  const precos = evento.ingressos.map((t) => t.preco);
  return { minimo: Math.min(...precos), maximo: Math.max(...precos) };
}

export function resumoVendas(evento: Evento) {
  const porTipo = evento.ingressos.map((t) => ({ tipo: t, total: t.preco * t.vendidos }));
  return {
    porTipo,
    totalVendido: porTipo.reduce((s, x) => s + x.total, 0),
    previsao: evento.ingressos.reduce((s, t) => s + t.preco * t.lugares, 0),
  };
}

export const eventoEsgotado = (evento: Evento) => evento.ingressos.every((t) => t.disponiveis === 0);
