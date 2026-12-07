export const emailValido = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
/** Telemóvel angolano: 9 dígitos, começa por 9. */
export const telemovelValido = (v: string) => /^9\d{8}$/.test(v.replace(/\s/g, ''));
/** IBAN angolano: AO06 + 21 dígitos. */
export const ibanValido = (v: string) => /^AO06\d{21}$/.test(v.replace(/\s/g, '').toUpperCase());
