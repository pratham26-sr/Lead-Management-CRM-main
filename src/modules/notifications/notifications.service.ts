import { Notification } from '@prisma/client';

import { parsePagination, buildPaginationMeta } from '../../core/utils/paginate';
import { PaginatedResult } from '../../core/types/pagination';
import { ForbiddenError, NotFoundError } from '../../core/errors/HttpErrors';
import { notificationsRepository } from './notifications.repository';
import { ListNotificationsQuery } from './notifications.schema';
import { notificationsQueueService } from './notifications-queue.service';

export class NotificationsService {
  async listNotifications(
    userId: string,
    query: ListNotificationsQuery,
  ): Promise<PaginatedResult<Notification>> {
    const pagination = parsePagination(query);
    const { notifications, total } = await notificationsRepository.findAll(userId, query, pagination);
    const meta = buildPaginationMeta(total, pagination);
    return { data: notifications, meta };
  }

  async getUnreadCount(userId: string): Promise<{ count: number }> {
    const count = await notificationsRepository.getUnreadCount(userId);
    return { count };
  }

  async markAsRead(id: string, userId: string): Promise<Notification> {
    const notification = await notificationsRepository.findById(id);
    if (!notification) throw new NotFoundError('Notification');

    if (notification.userId !== userId) {
      throw new ForbiddenError('You can only read your own notifications');
    }

    return notificationsRepository.markAsRead(id);
  }

  async markAllAsRead(userId: string): Promise<{ count: number }> {
    const result = await notificationsRepository.markAllAsRead(userId);
    return { count: result.count };
  }

  /**
   * Decoupled notification generation.
   * Inserts In-App Notification (DB record) synchronously.
   * Enqueues Email Notification (BullMQ job) asynchronously.
   */
  async createNotification(data: {
    userId: string;
    title: string;
    message: string;
    type: string;
    linkId?: string;
    linkType?: string;
  }): Promise<Notification> {
    // 1. Save in-app notification to DB
    const notification = await notificationsRepository.create(data);

    // 2. Queue external email asynchronously (safely handled via background jobs)
    void notificationsQueueService.queueExternalNotification(data);

    return notification;
  }

  // Trigger Helpers
  async notifyFollowUpCreated(followUp: { leadId: string; assignedUserId: string; lead: { leadName: string }; followUpDate: Date }): Promise<void> {
    await this.createNotification({
      userId: followUp.assignedUserId,
      title: 'New Follow-Up Scheduled',
      message: `A follow-up was scheduled with lead "${followUp.lead.leadName}" for ${followUp.followUpDate.toLocaleDateString()}`,
      type: 'FOLLOW_UP_CREATED',
      linkId: followUp.leadId, // LinkId points to Lead.id due to DB foreign key constraints!
      linkType: 'LEAD',
    });
  }

  async notifyFollowUpCompleted(followUp: { leadId: string; assignedUserId: string; lead: { leadName: string } }): Promise<void> {
    await this.createNotification({
      userId: followUp.assignedUserId,
      title: 'Follow-Up Completed',
      message: `Follow-up with lead "${followUp.lead.leadName}" was completed`,
      type: 'FOLLOW_UP_COMPLETED',
      linkId: followUp.leadId,
      linkType: 'LEAD',
    });
  }

  async notifyFollowUpDue(followUp: { leadId: string; assignedUserId: string; lead: { leadName: string } }): Promise<void> {
    await this.createNotification({
      userId: followUp.assignedUserId,
      title: 'Follow-Up Due Today',
      message: `You have an active follow-up due today with lead "${followUp.lead.leadName}"`,
      type: 'FOLLOW_UP_DUE',
      linkId: followUp.leadId,
      linkType: 'LEAD',
    });
  }

  async notifyFollowUpMissed(followUp: { leadId: string; assignedUserId: string; lead: { leadName: string } }): Promise<void> {
    await this.createNotification({
      userId: followUp.assignedUserId,
      title: 'Follow-Up Missed',
      message: `A follow-up with lead "${followUp.lead.leadName}" was not completed and has been marked as missed`,
      type: 'FOLLOW_UP_MISSED',
      linkId: followUp.leadId,
      linkType: 'LEAD',
    });
  }

  async notifyLeadConverted(leadId: string, userId: string): Promise<void> {
    await this.createNotification({
      userId,
      title: 'Lead Converted',
      message: 'A lead you are associated with has been marked as converted',
      type: 'LEAD_CONVERTED',
      linkId: leadId,
      linkType: 'LEAD',
    });
  }

  async notifyLeadReassigned(leadId: string, fromUserId: string, toUserId: string): Promise<void> {
    await this.createNotification({
      userId: toUserId,
      title: 'Lead Reassigned to You',
      message: 'A lead has been reassigned to you',
      type: 'LEAD_REASSIGNED',
      linkId: leadId,
      linkType: 'LEAD',
    });
  }

  async notifyHighPriorityLead(leadId: string, userId: string): Promise<void> {
    await this.createNotification({
      userId,
      title: 'High Priority Lead',
      message: 'A high priority lead has been assigned to you and requires immediate attention',
      type: 'HIGH_PRIORITY_LEAD',
      linkId: leadId,
      linkType: 'LEAD',
    });
  }
}

export const notificationsService = new NotificationsService();
