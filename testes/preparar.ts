import { afterEach, vi } from 'vitest';

// Nenhum teste envia emails a sério: `enviarEmail` fica substituído por um espião.
vi.mock('@/servidor/email', async (original) => {
  const modulo = await original<typeof import('@/servidor/email')>();
  return { ...modulo, enviarEmail: vi.fn(async () => {}) };
});

// A cache e a invalidação do Next só existem dentro de um pedido: nos testes passam a ser neutras.
vi.mock('next/cache', () => ({
  revalidateTag: vi.fn(),
  unstable_cache: <T extends (...a: never[]) => unknown>(fn: T) => fn,
}));

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});
