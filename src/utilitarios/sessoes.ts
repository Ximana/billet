import type { Sessao } from '@/tipos';

export interface ResumoSessoes { local: string; dataInicio: string; dataFim?: string; horario: string }

const hora = (h: string) => h.replace(':', 'h');
const intervalo = (s: Sessao) => `${hora(s.horaInicio)} - ${hora(s.horaFim)}`;

/** Ordena por data e hora de início (não altera o original). */
export const ordenarSessoes = <T extends { data: string; horaInicio: string }>(lista: T[]): T[] =>
  [...lista].sort((a, b) => (a.data + a.horaInicio).localeCompare(b.data + b.horaInicio));

/**
 * Resumo para cartões, pesquisa e emails: primeira e última data; um só horário/local se forem iguais em todas as
 * sessões, senão «Vários horários» / «Vários locais».
 */
export function resumirSessoes(sessoes: Sessao[]): ResumoSessoes {
  const lista = ordenarSessoes(sessoes);
  const primeira = lista[0];
  const ultima = lista[lista.length - 1];
  const horarios = new Set(lista.map(intervalo));
  const locais = [...new Set(lista.map((s) => s.local.trim()))];
  return {
    local: locais.length === 1 ? locais[0] : 'Vários locais',
    dataInicio: primeira.data,
    dataFim: ultima.data !== primeira.data ? ultima.data : undefined,
    horario: horarios.size === 1 ? intervalo(primeira) : 'Vários horários',
  };
}
