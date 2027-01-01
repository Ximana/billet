import { ErroAplicacao } from '../erros';

/** Dígitos de controlo do IBAN (ISO 13616, módulo 97): apanha números mal copiados antes de haver uma transferência. */
export function ibanComControloCerto(iban: string): boolean {
  const numero = [...`${iban.slice(4)}${iban.slice(0, 4)}`].map((c) => parseInt(c, 36)).join('');
  let resto = 0;
  for (const d of numero) resto = (resto * 10 + Number(d)) % 97;
  return resto === 1;
}

export function exigirIbanCerto(iban: string) {
  const msg = 'O IBAN tem um erro: confirme os números.';
  if (!ibanComControloCerto(iban)) throw new ErroAplicacao(msg, 422, { iban: msg });
}
