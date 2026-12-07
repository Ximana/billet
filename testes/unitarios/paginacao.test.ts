import { describe, expect, it } from 'vitest';
import { intervaloPaginas, lerPagina } from '@/utilitarios/paginacao';

describe('intervaloPaginas', () => {
  it.each([
    [1, 10, [1, 2, 3, 4, 5]],
    [5, 10, [3, 4, 5, 6, 7]],
    [10, 10, [6, 7, 8, 9, 10]],
    [2, 3, [1, 2, 3]],
    [1, 1, [1]],
  ])('página %i de %i', (pagina, paginas, esperado) => expect(intervaloPaginas(pagina, paginas)).toEqual(esperado));
});

describe('lerPagina', () => {
  it('aceita inteiros positivos e corrige o resto para 1', () => {
    expect(lerPagina('3')).toBe(3);
    expect(lerPagina(undefined)).toBe(1);
    expect(lerPagina('0')).toBe(1);
    expect(lerPagina('-4')).toBe(1);
    expect(lerPagina('abc')).toBe(1);
    expect(lerPagina('2.9')).toBe(2);
  });
  it('limita valores absurdos', () => expect(lerPagina('99999999')).toBe(10_000));
});
