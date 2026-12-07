import { describe, expect, it } from 'vitest';
import {
  formatarDataBarras, formatarKz, formatarPeriodoCurto, formatarPeriodoExtenso, formatarTempo, listarDias, normalizar,
} from '@/utilitarios/formatar';

describe('formatarKz', () => {
  it.each([
    [20000, '20.000,00 Kz'],
    [33440000, '33.440.000,00 Kz'],
    [0, '0,00 Kz'],
    [1234.5, '1.234,50 Kz'],
  ])('%s -> %s', (valor, esperado) => expect(formatarKz(valor)).toBe(esperado));
});

describe('períodos', () => {
  it('data única', () => expect(formatarPeriodoCurto('2027-10-30')).toBe('30 de Out.'));
  it('mesmo mês', () => expect(formatarPeriodoCurto('2027-07-10', '2027-07-12')).toBe('10 - 12 Jul.'));
  it('meses diferentes', () => expect(formatarPeriodoCurto('2027-10-30', '2027-11-02')).toBe('30 Out. - 2 Nov.'));
  it('extenso, mesmo mês', () => expect(formatarPeriodoExtenso('2027-11-08', '2027-11-09')).toBe('08 - 09 de Novembro de 2027'));
  it('extenso, dia único', () => expect(formatarPeriodoExtenso('2027-03-24')).toBe('24 de Março de 2027'));
  it('data com barras', () => expect(formatarDataBarras('2027-03-24')).toBe('24 / 03 / 2027'));
});

describe('listarDias', () => {
  it('inclui os dois extremos', () => expect(listarDias('2027-03-24', '2027-03-26')).toEqual(['2027-03-24', '2027-03-25', '2027-03-26']));
  it('sem data final devolve um dia', () => expect(listarDias('2027-03-24')).toEqual(['2027-03-24']));
  it('atravessa a mudança de mês', () => expect(listarDias('2027-01-30', '2027-02-02')).toHaveLength(4));
});

describe('formatarTempo', () => {
  it.each([[600, '10:00'], [59, '00:59'], [0, '00:00'], [125, '02:05']])('%s s -> %s', (s, e) => expect(formatarTempo(s)).toBe(e));
});

describe('normalizar', () => {
  it('remove acentos, maiúsculas e espaços nas pontas', () => {
    expect(normalizar('  Conferência ')).toBe('conferencia');
    expect(normalizar('Ângela Ñ')).toBe('angela n');
  });
});
