const MESES_ABREV = ['Jan.', 'Fev.', 'Mar.', 'Abr.', 'Mai.', 'Jun.', 'Jul.', 'Ago.', 'Set.', 'Out.', 'Nov.', 'Dez.'];
const MESES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

function partes(iso: string) {
  const [ano, mes, dia] = iso.split('-').map(Number);
  return { ano, mes: mes - 1, dia };
}

const dois = (n: number) => String(n).padStart(2, '0');

/** 20000 -> "20.000,00 Kz" */
export function formatarKz(valor: number): string {
  const [inteiro, decimais] = valor.toFixed(2).split('.');
  return `${inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, '.')},${decimais} Kz`;
}

/** "30 de Out." ou "10 - 12 Jul." */
export function formatarPeriodoCurto(inicio: string, fim?: string): string {
  const a = partes(inicio);
  if (!fim || fim === inicio) return `${a.dia} de ${MESES_ABREV[a.mes]}`;
  const b = partes(fim);
  if (a.mes === b.mes) return `${a.dia} - ${b.dia} ${MESES_ABREV[b.mes]}`;
  return `${a.dia} ${MESES_ABREV[a.mes]} - ${b.dia} ${MESES_ABREV[b.mes]}`;
}

/** "08 - 09 de Novembro de 2027" */
export function formatarPeriodoExtenso(inicio: string, fim?: string): string {
  const a = partes(inicio);
  if (!fim || fim === inicio) return `${dois(a.dia)} de ${MESES[a.mes]} de ${a.ano}`;
  const b = partes(fim);
  if (a.mes === b.mes) return `${dois(a.dia)} - ${dois(b.dia)} de ${MESES[b.mes]} de ${b.ano}`;
  return `${dois(a.dia)} de ${MESES[a.mes]} - ${dois(b.dia)} de ${MESES[b.mes]} de ${b.ano}`;
}

/** "24 / 03 / 2027" */
export function formatarDataBarras(iso: string): string {
  const { ano, mes, dia } = partes(iso);
  return `${dois(dia)} / ${dois(mes + 1)} / ${ano}`;
}

/** Lista de dias (AAAA-MM-DD) entre duas datas, inclusive. */
export function listarDias(inicio: string, fim?: string): string[] {
  const dias: string[] = [];
  const cursor = new Date(`${inicio}T12:00:00Z`);
  const limite = new Date(`${fim ?? inicio}T12:00:00Z`);
  while (cursor <= limite && dias.length < 31) {
    dias.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return dias;
}

/** 600 -> "10:00" */
export function formatarTempo(segundos: number): string {
  return `${dois(Math.floor(segundos / 60))}:${dois(segundos % 60)}`;
}

/** Remove acentos e põe em minúsculas, para pesquisas. */
export function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

/** "01/12/2026 14:35" na hora de Luanda. */
export function formatarDataHora(valor: string | Date): string {
  return new Date(valor).toLocaleString('pt-AO', { timeZone: 'Africa/Luanda', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

/** Ligação `wa.me` que abre o WhatsApp com a mensagem pronta. Aceita números angolanos de 9 dígitos (+244) ou já com indicativo; sem número, o utilizador escolhe o contacto. */
export function ligacaoWhatsApp(texto: string, telemovel?: string | null): string {
  const digitos = (telemovel ?? '').replace(/\D/g, '');
  const numero = /^9\d{8}$/.test(digitos) ? `244${digitos}` : digitos.length >= 11 ? digitos : '';
  return `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;
}
