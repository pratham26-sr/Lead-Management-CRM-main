import { Job } from 'bullmq';

import { logger } from '../../shared/logger';
import { LeadNotificationJobData } from '../queue';
import { NotificationPublisher } from '../../core/services/notification-publisher.service';
import { prisma } from '../../shared/prisma.client';
import { sendEmail, emailTemplates } from '../../shared/email/email.service';

/**
 * Lead notification processor.
 * Handles sending notifications (email, push, etc.) for lead events.
 * Replace the placeholder logger calls with real email/push integration.
 */
export async function leadNotificationProcessor(
  job: Job<LeadNotificationJobData>,
): Promise<{ success: boolean; sentAt: Date }> {
  const { type, leadId, leadTitle, recipientUserId, recipientEmail, recipientName, metadata } = job.data;

  logger.info(`Processing notification job`, { jobId: job.id, type, leadId, recipientEmail });

  // Template map — extend with real email service integration
  const templates: Record<string, string> = {
    LEAD_CREATED: `Hi ${recipientName}, a new lead "${leadTitle}" has been created and assigned to you.`,
    LEAD_STATUS_CHANGED: `Hi ${recipientName}, the lead "${leadTitle}" status changed to ${String(metadata?.newStatus ?? 'Unknown')}.`,
    LEAD_ASSIGNED: `Hi ${recipientName}, you have been assigned to lead "${leadTitle}".`,
    ACTIVITY_ADDED: `Hi ${recipientName}, a new activity was added to lead "${leadTitle}".`,
    FOLLOW_UP_CREATED: `Hi ${recipientName}, a new follow-up has been scheduled for lead "${leadTitle}".`,
    FOLLOW_UP_COMPLETED: `Hi ${recipientName}, the follow-up for lead "${leadTitle}" has been marked as completed.`,
    FOLLOW_UP_DUE: `Hi ${recipientName}, you have a follow-up due today for lead "${leadTitle}".`,
    FOLLOW_UP_MISSED: `Hi ${recipientName}, a follow-up for lead "${leadTitle}" was not completed and has been marked as missed.`,
    LEAD_CONVERTED: `Hi ${recipientName}, the lead "${leadTitle}" has been converted.`,
    LEAD_REASSIGNED: `Hi ${recipientName}, the lead "${leadTitle}" has been reassigned to you.`,
    HIGH_PRIORITY_LEAD: `Hi ${recipientName}, the lead "${leadTitle}" has been marked as high priority and requires your attention.`,
  };

  const message = templates[type] ?? `Update regarding lead "${leadTitle}"`;

  // ─── Integrate with your email provider here ───────────────────────────────
  if (recipientUserId) {
    try {
      const user = await prisma.user.findUnique({ where: { id: recipientUserId } });
      if (user && user.email) {
        let emailData;
        if (type === 'LEAD_ASSIGNED') {
          emailData = emailTemplates.leadAssigned(leadTitle, user.firstName);
        } else if (type === 'FOLLOW_UP_DUE') {
          emailData = emailTemplates.followUpDue(leadTitle);
        } else if (type === 'FOLLOW_UP_MISSED') {
          emailData = emailTemplates.followUpMissed(leadTitle);
        }
        
        if (emailData) {
          await sendEmail(user.email, emailData.subject, emailData.html);
        } else {
          // Fallback
          logger.info(`[EMAIL STUB] → ${user.email}: ${message}`, { type, leadId });
        }
      }
    } catch (err) {
      logger.error(`Failed to send email for job ${job.id}`, err);
    }
  } else if (recipientEmail) {
    logger.info(`[EMAIL STUB] → ${recipientEmail}: ${message}`, { type, leadId });
  }

  // Publish to Realtime SSE layer
  if (recipientUserId) {
    await NotificationPublisher.publishToUser(recipientUserId, type, {
      title: type.replace(/_/g, ' '),
      message,
      leadId,
      linkId: leadId,
      linkType: 'LEAD',
    });
  }

  await job.updateProgress(100);
  return { success: true, sentAt: new Date() };
}
