import { describe, expect, it, vi } from 'vitest';
import { limitar } from '@/servidor/limitador';
import { erroDe } from '../ajuda/erros';

describe('limitador', () => {
  it('bloqueia depois do máximo com 429', () => {
    for (let i = 0; i < 3; i++) limitar('a', 3, 1000);
    expect(erroDe(() => limitar('a', 3, 1000))).toMatchObject({ estado: 429 });
  });

  it('chaves diferentes não se afectam', () => {
    for (let i = 0; i < 3; i++) limitar('b', 3, 1000);
    expect(() => limitar('c', 3, 1000)).not.toThrow();
  });

  it('a janela recomeça depois de passar o tempo', () => {
    vi.useFakeTimers();
    for (let i = 0; i < 2; i++) limitar('d', 2, 1000);
    expect(() => limitar('d', 2, 1000)).toThrow();
    vi.advanceTimersByTime(1001);
    expect(() => limitar('d', 2, 1000)).not.toThrow();
  });
});
