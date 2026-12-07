import 'server-only';
import { PrismaClient } from '@prisma/client';

const global_ = globalThis as unknown as { prisma?: PrismaClient };

/**
 * Instância única do Prisma (evita múltiplas ligações com o hot reload).
 * O tamanho do pool define-se no URL: `?connection_limit=10&pool_timeout=10` (ver README, «Desempenho»).
 */
export const bd = global_.prisma ?? new PrismaClient({ log: process.env.NODE_ENV === 'production' ? ['error'] : ['warn', 'error'] });
if (process.env.NODE_ENV !== 'production') global_.prisma = bd;
