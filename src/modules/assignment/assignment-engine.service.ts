import { ActivityType, AuditAction } from '@prisma/client';
import { prisma } from '../../shared/prisma.client';
import { logger } from '../../shared/logger';
import { roundRobinService } from './round-robin.service';
import { enqueueLeadNotification, LeadAssignmentJobData } from '../../jobs/queue';
import { notificationsService } from '../notifications/notifications.service';

export class AssignmentEngineService {
  /**
   * Process a lead assignment job idempotently.
   * Ensures the database state is respected, executes the assignment in a transaction,
   * logs to LeadActivity and AuditLog, and triggers downstream notifications.
   */
  async processAssignment(jobData: LeadAssignmentJobData): Promise<void> {
    const { leadId, assignedById, strategy } = jobData;

    // 1. Fetch current lead state
    const lead = await prisma.lead.findUnique({
      where: { id: leadId },
      select: { id: true, assignedToId: true, leadName: true },
    });

    if (!lead) {
      logger.warn(`Assignment Engine: Lead not found`, { leadId });
      return;
    }

    let targetUserId = jobData.assignedToId;

    // 2. Resolve Target User based on Strategy
    if (strategy === 'ROUND_ROBIN') {
      // Idempotency check: If already assigned and strategy is round robin, skip to prevent double assignment.
      if (lead.assignedToId) {
        logger.info(`Assignment Engine: Lead already assigned, skipping ROUND_ROBIN`, { leadId, assignedToId: lead.assignedToId });
        return;
      }
      
      const nextUser = await this.getNextValidRoundRobinUser();
      if (!nextUser) {
        logger.error(`Assignment Engine: No active users available in Round Robin pool`, { leadId });
        return;
      }
      targetUserId = nextUser;
    }

    if (!targetUserId) {
      logger.error(`Assignment Engine: Target user could not be resolved`, { leadId, strategy });
      return;
    }

    // 3. Prevent redundant assignment to the same user
    if (lead.assignedToId === targetUserId) {
      logger.info(`Assignment Engine: Lead is already assigned to this user`, { leadId, targetUserId });
      return;
    }

    // 4. Validate Target User is Active
    const assignee = await prisma.user.findFirst({
      where: { id: targetUserId, isActive: true, deletedAt: null },
      select: { id: true, email: true, firstName: true, lastName: true },
    });

    if (!assignee) {
      logger.warn(`Assignment Engine: Target user is inactive or deleted`, { leadId, targetUserId });
      // If round robin picked a bad user (race condition between pool sync and this), 
      // we throw so the job retries and picks a new user from the updated pool on next attempt.
      throw new Error(`Assignee ${targetUserId} is invalid or inactive`);
    }

    const previousAssignedToId = lead.assignedToId;

    // 5. Execute DB Updates Transactionally
    await prisma.$transaction(async (tx) => {
      // Update Lead
      await tx.lead.update({
        where: { id: leadId },
        data: { assignedToId: targetUserId },
      });

      // Log Lead Activity
      await tx.leadActivity.create({
        data: {
          leadId,
          createdById: assignedById,
          type: ActivityType.ASSIGNMENT_CHANGE,
          title: `Lead assigned via ${strategy}`,
          metadata: {
            previousAssignedToId,
            newAssignedToId: targetUserId,
            strategy,
          },
          isInternal: false,
        }
      });

      // Write Audit Log
      await tx.auditLog.create({
        data: {
          userId: assignedById,
          action: AuditAction.LEAD_ASSIGN,
          resource: 'Lead',
          resourceId: leadId,
          oldValues: previousAssignedToId ? { assignedToId: previousAssignedToId } : {},
          newValues: { assignedToId: targetUserId, strategy },
        }
      });
    });

    logger.info(`Assignment Engine: Successfully assigned lead`, { leadId, targetUserId, strategy });

    // 6. Persist in-app notification to DB and trigger external notification asynchronously
    await notificationsService.createNotification({
      userId: targetUserId,
      title: lead.leadName,
      message: `You have been assigned a new lead via ${strategy}.`,
      type: 'LEAD_ASSIGNED',
      linkId: leadId,
      linkType: 'LEAD',
    });

    // 7. Enqueue email/SSE notification via BullMQ
    await enqueueLeadNotification({
      type: 'LEAD_ASSIGNED',
      leadId: leadId,
      leadTitle: lead.leadName,
      recipientUserId: targetUserId,
      recipientEmail: assignee.email,
      recipientName: `${assignee.firstName} ${assignee.lastName}`,
    });
  }

  /**
   * Safe wrapper to fetch the next valid user from Redis, handling edge cases.
   */
  private async getNextValidRoundRobinUser(): Promise<string | null> {
    // We try up to 3 times to get a valid user in case the pool has stale data 
    // before the sync catches up.
    for (let i = 0; i < 3; i++) {
      const nextUserId = await roundRobinService.getNextUser();
      if (!nextUserId) return null;

      // Double-check DB to ensure they are still active
      const isActive = await prisma.user.count({
        where: { id: nextUserId, isActive: true, deletedAt: null }
      });

      if (isActive > 0) {
        return nextUserId;
      } else {
        // User is inactive, remove them from the pool manually to clean it up
        await roundRobinService.removeUser(nextUserId);
      }
    }
    return null; // Exhausted attempts
  }
}

export const assignmentEngineService = new AssignmentEngineService();
