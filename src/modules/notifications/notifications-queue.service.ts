import { prisma } from '../../shared/prisma.client';
import { enqueueLeadNotification, LeadNotificationJobData } from '../../jobs/queue';
import { logger } from '../../shared/logger';

// All notification types that can be forwarded as BullMQ email jobs
const VALID_JOB_TYPES = new Set<LeadNotificationJobData['type']>([
  'LEAD_CREATED',
  'LEAD_STATUS_CHANGED',
  'LEAD_ASSIGNED',
  'ACTIVITY_ADDED',
  'FOLLOW_UP_CREATED',
  'FOLLOW_UP_COMPLETED',
  'FOLLOW_UP_DUE',
  'FOLLOW_UP_MISSED',
  'LEAD_CONVERTED',
  'LEAD_REASSIGNED',
  'HIGH_PRIORITY_LEAD',
]);

export class NotificationsQueueService {
  async queueExternalNotification(data: {
    userId: string;
    title: string;
    message: string;
    type: string;
    linkId?: string;
    linkType?: string;
  }): Promise<void> {
    try {
      const recipient = await prisma.user.findFirst({
        where: { id: data.userId, deletedAt: null, isActive: true },
      });

      if (!recipient || !recipient.email) return;

      // Preserve the exact notification type through the BullMQ job.
      // Fall back to ACTIVITY_ADDED only for unknown/unrecognised types.
      const jobType: LeadNotificationJobData['type'] = VALID_JOB_TYPES.has(
        data.type as LeadNotificationJobData['type'],
      )
        ? (data.type as LeadNotificationJobData['type'])
        : 'ACTIVITY_ADDED';

      await enqueueLeadNotification({
        type: jobType,
        leadId: data.linkId ?? '00000000-0000-0000-0000-000000000000',
        leadTitle: data.title,
        recipientUserId: recipient.id,
        recipientEmail: recipient.email,
        recipientName: `${recipient.firstName} ${recipient.lastName}`,
        metadata: { message: data.message },
      });
    } catch (error) {
      logger.error('Failed to queue external notification job', { error, userId: data.userId });
    }
  }
}

export const notificationsQueueService = new NotificationsQueueService();
