import { describe, expect, it } from 'vitest';
import { emailValido, ibanValido, telemovelValido } from '@/utilitarios/validacao';

describe('validação no cliente', () => {
  it('email', () => {
    expect(emailValido('a@b.co')).toBe(true);
    expect(emailValido('a@b')).toBe(false);
    expect(emailValido('sem-arroba')).toBe(false);
  });
  it('telemóvel angolano', () => {
    expect(telemovelValido('923456789')).toBe(true);
    expect(telemovelValido('923 456 789')).toBe(true);
    expect(telemovelValido('823456789')).toBe(false);
    expect(telemovelValido('92345678')).toBe(false);
  });
  it('IBAN angolano', () => {
    expect(ibanValido(`AO06${'0'.repeat(21)}`)).toBe(true);
    expect(ibanValido(`ao06 ${'0'.repeat(21)}`)).toBe(true);
    expect(ibanValido(`AO07${'0'.repeat(21)}`)).toBe(false);
    expect(ibanValido(`AO06${'0'.repeat(20)}`)).toBe(false);
  });
});
