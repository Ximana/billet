export const MAX_SESSOES = 30;
export const MAX_TIPOS = 20;

/** Sugestões rápidas; o organizador pode sempre escrever o nome que quiser. */
export const PREDEFINIDOS = ['Normal', 'VIP', 'Camarote', 'Bancada', 'Frente', 'Pista', 'Estudante', 'Criança'];

/** «2030-05-10» -> «2030-05-11» (sem depender do fuso horário). */
export function diaSeguinte(iso: string): string {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d + 1)).toISOString().slice(0, 10);
}
