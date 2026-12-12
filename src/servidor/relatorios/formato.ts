import type { SessaoRelatorio } from './tipos';

/** Formatação partilhada pelos relatórios. Datas como no modelo da Billet: «2027 – 03 – 24». */
export const dataRelatorio = (iso: string) => iso.split('-').join(' – ');
export const dataRelatorioInvertida = (iso: string) => iso.split('-').reverse().join(' – ');

/** 13250000 -> «13 250 000,00» (espaço como separador de milhares, vírgula decimal). */
export function kz(valor: number): string {
  const [inteiro, dec] = valor.toFixed(2).split('.');
  return `${inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')},${dec}`;
}

/** «2027 – 03 – 24 | 09:00 – 15:00 | Local» para cada sessão. */
export const linhaSessao = (s: { data: string; horaInicio: string; horaFim: string }) =>
  `${dataRelatorio(s.data)} | ${s.horaInicio} – ${s.horaFim}`;

/** Instante em Luanda (UTC+1, sem horário de verão). */
export function agoraEmLuanda(agora = new Date()) {
  const l = new Date(agora.getTime() + 3_600_000);
  const iso = l.toISOString();
  return { data: dataRelatorioInvertida(iso.slice(0, 10)), hora: iso.slice(11, 19), isoData: iso.slice(0, 10) };
}

/** Nome de ficheiro seguro. */
export const nomeSeguro = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'evento';

export interface LinhaInfo { rotulo: string; valor: string }

/**
 * Linhas de informação do cabeçalho do relatório. Com uma só sessão (ou o mesmo local em todas) mostra «DATA» e «LOCAL»;
 * com locais diferentes, cada sessão traz o seu local.
 */
export function linhasInfo(d: { evento: string; organizacao: string; sessoes: SessaoRelatorio[]; periodoVenda: { de: string; ate: string } }): LinhaInfo[] {
  const locais = [...new Set(d.sessoes.map((s) => s.local))];
  const formatos = new Set(d.sessoes.map((s) => s.formato).filter(Boolean));
  const categorias = new Set(d.sessoes.map((s) => s.categoria).filter(Boolean));
  const linhas: LinhaInfo[] = [{ rotulo: 'EVENTO', valor: d.evento.toUpperCase() }, { rotulo: 'ORGANIZAÇÃO', valor: d.organizacao.toUpperCase() }];
  if (locais.length <= 1 && formatos.size <= 1 && categorias.size <= 1) {
    d.sessoes.forEach((s, i) => linhas.push({ rotulo: i === 0 ? 'DATA' : '', valor: linhaSessao(s) }));
    linhas.push({ rotulo: 'LOCAL', valor: (locais[0] ?? '').toUpperCase() });
    if (categorias.size === 1) linhas.push({ rotulo: 'CATEGORIA', valor: [...categorias][0]!.toUpperCase() });
    if (formatos.size === 1) linhas.push({ rotulo: 'FORMATO', valor: [...formatos][0]!.toUpperCase() });
  } else {
    // Sessões diferentes entre si: cada uma traz o seu local, categoria e formato.
    d.sessoes.forEach((s, i) => linhas.push({
      rotulo: i === 0 ? 'SESSÕES' : '',
      valor: [linhaSessao(s), s.categoria, s.formato, s.local].filter(Boolean).map((v, k) => (k === 0 ? v : String(v).toUpperCase())).join(' | '),
    }));
  }
  linhas.push({ rotulo: 'PERÍODO DE VENDA', valor: `${d.periodoVenda.de} | ${d.periodoVenda.ate}` });
  return linhas;
}
