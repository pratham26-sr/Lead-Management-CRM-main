import { Worker, WorkerOptions } from 'bullmq';

import { bullMQConnection } from '../../shared/redis.client';
import { logger } from '../../shared/logger';
import { authRepository } from '../../modules/auth/auth.repository';
import {
  QUEUE_NAMES,
  LeadAssignmentJobData,
  LeadNotificationJobData,
  CleanupJobData,
  CheckMissedFollowUpsJobData,
} from '../queue';
import { leadAssignmentProcessor } from '../processors/lead-assignment.processor';
import { leadNotificationProcessor } from '../processors/lead-notification.processor';
import { followUpProcessor } from '../processors/follow-up.processor';

const workerOptions: WorkerOptions = {
  connection: bullMQConnection,
  concurrency: 5,
  removeOnComplete: { count: 100 },
  removeOnFail: { count: 500 },
};

/**
 * Initializes all BullMQ workers.
 * Call this from server.ts after Redis is connected.
 */
export function startWorkers(): Worker[] {
  const workers: Worker[] = [];

  // ─── Lead Assignment Worker ─────────────────────────────────────────────────
  const leadAssignmentWorker = new Worker<LeadAssignmentJobData>(
    QUEUE_NAMES.LEAD_ASSIGNMENT,
    leadAssignmentProcessor,
    { ...workerOptions, concurrency: 3 },
  );

  leadAssignmentWorker.on('completed', (job, result) => {
    logger.info(`Lead assignment job completed`, { jobId: job.id, result });
  });

  leadAssignmentWorker.on('failed', (job, error) => {
    logger.error(`Lead assignment job failed`, {
      jobId: job?.id,
      error: error.message,
      attemptsMade: job?.attemptsMade,
    });
  });

  workers.push(leadAssignmentWorker);

  // ─── Lead Notification Worker ───────────────────────────────────────────────
  const leadNotificationWorker = new Worker<LeadNotificationJobData>(
    QUEUE_NAMES.LEAD_NOTIFICATION,
    leadNotificationProcessor,
    { ...workerOptions, concurrency: 10 },
  );

  leadNotificationWorker.on('completed', (job) => {
    logger.debug(`Notification job completed`, { jobId: job.id });
  });

  leadNotificationWorker.on('failed', (job, error) => {
    logger.error(`Notification job failed`, { jobId: job?.id, error: error.message });
  });

  workers.push(leadNotificationWorker);

  // ─── Cleanup Worker ─────────────────────────────────────────────────────────
  const cleanupWorker = new Worker<CleanupJobData>(
    QUEUE_NAMES.CLEANUP,
    async (job) => {
      if (job.data.task === 'EXPIRE_REFRESH_TOKENS') {
        const count = await authRepository.deleteExpiredRefreshTokens();
        logger.info(`Cleanup: deleted ${count} expired refresh tokens`);
        return { deleted: count };
      }
      return { deleted: 0 };
    },
    { ...workerOptions, concurrency: 1 },
  );

  cleanupWorker.on('failed', (job, error) => {
    logger.error(`Cleanup job failed`, { task: job?.data.task, error: error.message });
  });

  workers.push(cleanupWorker);

  // ─── Follow-Up Worker ───────────────────────────────────────────────────────
  const followUpWorker = new Worker<CheckMissedFollowUpsJobData>(
    QUEUE_NAMES.FOLLOW_UP,
    followUpProcessor,
    { ...workerOptions, concurrency: 1 }, // single-concurrency; only one scan should run at a time
  );

  followUpWorker.on('completed', (job, result) => {
    logger.info(`Follow-up scan job completed`, { jobId: job.id, result });
  });

  followUpWorker.on('failed', (job, error) => {
    logger.error(`Follow-up scan job failed`, {
      jobId: job?.id,
      error: error.message,
      attemptsMade: job?.attemptsMade,
    });
  });

  workers.push(followUpWorker);

  logger.info(`BullMQ workers started (${workers.length} workers)`);
  return workers;
}

/**
 * Gracefully close all workers.
 */
export async function stopWorkers(workers: Worker[]): Promise<void> {
  await Promise.all(workers.map((w) => w.close()));
  logger.info('BullMQ workers stopped');
}
