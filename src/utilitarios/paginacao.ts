export const POR_PAGINA_ADMIN = 30;
export const totalPaginas = (n: number, porPagina = POR_PAGINA_ADMIN) => Math.max(Math.ceil(n / porPagina), 1);

/** Números de página a mostrar à volta da actual (por omissão, no máximo 5). */
export function intervaloPaginas(pagina: number, paginas: number, janela = 5): number[] {
  const tamanho = Math.min(janela, paginas);
  let inicio = Math.max(pagina - Math.floor(tamanho / 2), 1);
  inicio = Math.min(inicio, paginas - tamanho + 1);
  return Array.from({ length: tamanho }, (_, i) => inicio + i);
}

/** Converte o parâmetro `?pagina=` (texto) num inteiro ≥ 1. */
export const lerPagina = (valor: string | undefined) => {
  const n = Number.parseInt(valor ?? '1', 10);
  return Number.isFinite(n) && n >= 1 ? Math.min(n, 10_000) : 1;
};
