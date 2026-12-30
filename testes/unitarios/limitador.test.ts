import { describe, expect, it, vi } from 'vitest';
import { limitarEmMemoria } from '@/servidor/limitador';
import { erroDe } from '../ajuda/erros';

vi.mock('@/servidor/bd', () => ({ bd: {} }));

describe('limitador em memória', () => {
  it('bloqueia depois do máximo com 429', () => {
    for (let i = 0; i < 3; i++) limitarEmMemoria('a', 3, 1000);
    expect(erroDe(() => limitarEmMemoria('a', 3, 1000))).toMatchObject({ estado: 429 });
  });

  it('chaves diferentes não se afectam', () => {
    for (let i = 0; i < 3; i++) limitarEmMemoria('b', 3, 1000);
    expect(() => limitarEmMemoria('c', 3, 1000)).not.toThrow();
  });

  it('a janela recomeça depois de passar o tempo', () => {
    vi.useFakeTimers();
    for (let i = 0; i < 2; i++) limitarEmMemoria('d', 2, 1000);
    expect(() => limitarEmMemoria('d', 2, 1000)).toThrow();
    vi.advanceTimersByTime(1001);
    expect(() => limitarEmMemoria('d', 2, 1000)).not.toThrow();
  });
});
