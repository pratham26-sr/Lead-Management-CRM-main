import 'dotenv/config';
import http from 'http';

import { env } from './config/app.config';
import { createApp } from './app';
import { prisma, disconnectPrisma } from './shared/prisma.client';
import { connectRedis, disconnectRedis } from './shared/redis.client';
import { logger } from './shared/logger';
import { startWorkers, stopWorkers } from './jobs/workers/lead.worker';
import { scheduleRecurringJobs } from './jobs/queue';
import { roundRobinService } from './modules/assignment/round-robin.service';

async function bootstrap(): Promise<void> {
  logger.info(`Starting ${env.APP_NAME}...`);

  // ─── 1. Connect to PostgreSQL ─────────────────────────────────────────────
  try {
    await prisma.$connect();
    logger.info('PostgreSQL connected');
  } catch (error) {
    logger.error('PostgreSQL connection failed', { error });
    process.exit(1);
  }

  // ─── 2. Connect to Redis ──────────────────────────────────────────────────
  try {
    await connectRedis();
  } catch (error) {
    logger.warn('Redis connection failed - continuing without Redis for UI testing', { error });
  }

  // ─── 3. Seed Round-Robin Pool ─────────────────────────────────────────────
  try {
    await roundRobinService.syncActiveUsers();
    console.log('[Assignment] Round-robin pool seeded');
  } catch (err) {
    console.error('[Assignment] Failed to seed round-robin pool:', err);
  }

  // ─── 4. Start BullMQ Workers ──────────────────────────────────────────────
  const workers = startWorkers();

  // ─── 5. Schedule Recurring Jobs ───────────────────────────────────────────
  try {
    await scheduleRecurringJobs();
  } catch (error) {
    logger.warn('Failed to schedule recurring jobs', { error });
  }

  // ─── 6. Create & Start HTTP Server ───────────────────────────────────────
  const app = createApp();
  const server = http.createServer(app);

  server.listen(env.PORT, () => {
    logger.info(`🚀 ${env.APP_NAME} running`, {
      port: env.PORT,
      environment: env.NODE_ENV,
      api: `http://localhost:${env.PORT}/api/${env.API_VERSION}`,
      docs: `http://localhost:${env.PORT}/api/docs`,
      health: `http://localhost:${env.PORT}/health`,
      bullBoard: `http://localhost:${env.PORT}${env.BULL_BOARD_PATH}`,
    });
  });

  // ─── Graceful Shutdown ────────────────────────────────────────────────────
  const shutdown = async (signal: string): Promise<void> => {
    logger.info(`${signal} received — graceful shutdown initiated`);

    // Stop accepting new connections
    server.close(async () => {
      logger.info('HTTP server closed');

      try {
        // Stop workers
        await stopWorkers(workers);

        // Disconnect Prisma
        await disconnectPrisma();

        // Disconnect Redis
        await disconnectRedis();

        logger.info('Graceful shutdown complete');
        process.exit(0);
      } catch (error) {
        logger.error('Error during graceful shutdown', { error });
        process.exit(1);
      }
    });

    // Force exit after 30s if graceful shutdown hangs
    setTimeout(() => {
      logger.error('Forced shutdown after 30s timeout');
      process.exit(1);
    }, 30_000).unref();
  };

  process.on('SIGTERM', () => void shutdown('SIGTERM'));
  process.on('SIGINT', () => void shutdown('SIGINT'));

  // ─── Unhandled Errors ─────────────────────────────────────────────────────
  process.on('uncaughtException', (error) => {
    logger.error('Uncaught exception', { error: error.message, stack: error.stack });
    process.exit(1);
  });

  process.on('unhandledRejection', (reason) => {
    logger.error('Unhandled promise rejection', { reason });
    process.exit(1);
  });
}

void bootstrap();
