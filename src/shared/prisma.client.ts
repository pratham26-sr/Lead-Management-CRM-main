import { PrismaClient } from '@prisma/client';

import { logger } from './logger';

// Singleton Prisma client — prevents connection pool exhaustion
const globalForPrisma = globalThis as unknown as { prisma: PrismaClient };

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    log:
      process.env.NODE_ENV !== 'production'
        ? [
            { level: 'query', emit: 'event' },
            { level: 'error', emit: 'event' },
            { level: 'warn', emit: 'event' },
          ]
        : [{ level: 'error', emit: 'event' }],
  });

// Log slow queries in development
if (process.env.NODE_ENV === 'development') {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (prisma as any).$on('query', (e: { duration: number; query: string; params: string }) => {
    if (e.duration > 200) {
      logger.warn(`Slow query detected (${e.duration}ms)`, {
        query: e.query,
        params: e.params,
      });
    }
  });
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
(prisma as any).$on('error', (e: { message: string; target: string }) => {
  logger.error('Prisma error', { message: e.message, target: e.target });
});

if (process.env.NODE_ENV !== 'production') {
  globalForPrisma.prisma = prisma;
}

/**
 * Gracefully disconnect from Prisma on process exit.
 */
export async function disconnectPrisma(): Promise<void> {
  await prisma.$disconnect();
}
