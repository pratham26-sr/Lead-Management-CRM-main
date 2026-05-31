import { Queue, QueueOptions } from 'bullmq';

import { bullMQConnection } from '../shared/redis.client';
import { logger } from '../shared/logger';

// ─── Queue Names ──────────────────────────────────────────────────────────────
export const QUEUE_NAMES = {
  LEAD_ASSIGNMENT: 'lead-assignment',
  LEAD_NOTIFICATION: 'lead-notification',
  CLEANUP: 'cleanup',
  FOLLOW_UP: 'follow-up',
} as const;

export type QueueName = (typeof QUEUE_NAMES)[keyof typeof QUEUE_NAMES];

// ─── Default Queue Options ────────────────────────────────────────────────────
const defaultQueueOptions: QueueOptions = {
  connection: bullMQConnection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 1000,
    },
    removeOnComplete: { count: 100, age: 24 * 3600 }, // Keep last 100 completed, max 24h
    removeOnFail: { count: 500, age: 7 * 24 * 3600 }, // Keep last 500 failed, max 7d
  },
};

// ─── Queue Instances ──────────────────────────────────────────────────────────
export const leadAssignmentQueue = new Queue(QUEUE_NAMES.LEAD_ASSIGNMENT, defaultQueueOptions);

export const leadNotificationQueue = new Queue(QUEUE_NAMES.LEAD_NOTIFICATION, defaultQueueOptions);

export const cleanupQueue = new Queue(QUEUE_NAMES.CLEANUP, {
  ...defaultQueueOptions,
  defaultJobOptions: {
    ...defaultQueueOptions.defaultJobOptions,
    attempts: 1, // Cleanup jobs don't need retries
  },
});

export const followUpQueue = new Queue(QUEUE_NAMES.FOLLOW_UP, {
  ...defaultQueueOptions,
  defaultJobOptions: {
    ...defaultQueueOptions.defaultJobOptions,
    attempts: 3,
  },
});

// ─── Queue Event Logging ──────────────────────────────────────────────────────
[leadAssignmentQueue, leadNotificationQueue, cleanupQueue, followUpQueue].forEach((queue) => {
  queue.on('error', (error) => {
    logger.error(`Queue error [${queue.name}]`, { error: error.message });
  });
});

// ─── Job Type Definitions ─────────────────────────────────────────────────────
export interface LeadAssignmentJobData {
  leadId: string;
  assignedToId?: string; // Optional for ROUND_ROBIN
  assignedById: string; // The user who triggered this (or system)
  leadTitle: string;
  strategy: 'ROUND_ROBIN' | 'MANUAL';
}

export interface LeadNotificationJobData {
  type:
    | 'LEAD_CREATED'
    | 'LEAD_STATUS_CHANGED'
    | 'LEAD_ASSIGNED'
    | 'ACTIVITY_ADDED'
    | 'FOLLOW_UP_CREATED'
    | 'FOLLOW_UP_COMPLETED'
    | 'FOLLOW_UP_DUE'
    | 'FOLLOW_UP_MISSED'
    | 'LEAD_CONVERTED'
    | 'LEAD_REASSIGNED'
    | 'HIGH_PRIORITY_LEAD';
  leadId: string;
  leadTitle: string;
  recipientUserId: string;
  recipientEmail: string;
  recipientName: string;
  metadata?: Record<string, unknown>;
}

export interface CleanupJobData {
  task: 'EXPIRE_REFRESH_TOKENS' | 'SOFT_DELETE_OLD_LEADS';
}

// eslint-disable-next-line @typescript-eslint/no-empty-interface
export interface CheckMissedFollowUpsJobData {
  // No payload needed – the processor queries the DB directly
}

// ─── Job Helpers ──────────────────────────────────────────────────────────────
export async function enqueueLeadAssignment(data: LeadAssignmentJobData): Promise<void> {
  await leadAssignmentQueue.add('assign-lead', data, {
    priority: 2,
  });
  logger.info(`Lead assignment job queued`, { leadId: data.leadId });
}

export async function enqueueLeadNotification(data: LeadNotificationJobData): Promise<void> {
  await leadNotificationQueue.add(`notify-${data.type}`, data, {
    priority: 1,
    delay: 1000, // Small delay to batch rapid changes
  });
}

export async function enqueueCleanup(task: CleanupJobData['task']): Promise<void> {
  await cleanupQueue.add('cleanup', { task }, {
    jobId: `cleanup-${task}`, // Dedup by jobId
  });
}

/**
 * Schedule recurring cleanup and maintenance jobs.
 */
export async function scheduleRecurringJobs(): Promise<void> {
  // Clean expired refresh tokens every 6 hours
  await cleanupQueue.add(
    'cleanup',
    { task: 'EXPIRE_REFRESH_TOKENS' } as CleanupJobData,
    {
      jobId: 'recurring-expire-tokens',
      repeat: { pattern: '0 */6 * * *' }, // Every 6 hours
    },
  );

  // Detect overdue PENDING follow-ups and mark them MISSED — runs every 15 minutes
  await followUpQueue.add(
    'check-missed-followups',
    {} as CheckMissedFollowUpsJobData,
    {
      jobId: 'recurring-check-missed-followups',
      repeat: { every: 15 * 60 * 1000 }, // 15 minutes in milliseconds
    },
  );

  logger.info('Recurring BullMQ jobs scheduled');
}
