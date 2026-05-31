import { Role, ActivityType } from '@prisma/client';

import { prisma } from '../../shared/prisma.client';
import { ForbiddenError, NotFoundError, BadRequestError } from '../../core/errors/HttpErrors';
import { parsePagination, buildPaginationMeta } from '../../core/utils/paginate';
import { PaginatedResult } from '../../core/types/pagination';
import { logger } from '../../shared/logger';
import { followUpsRepository, FollowUpDto } from './follow-ups.repository';
import { leadActivitiesRepository } from '../lead-activities/lead-activities.repository';
import { notificationsService } from '../notifications/notifications.service';
import { CreateFollowUpInput, UpdateFollowUpInput, ListFollowUpsQuery } from './follow-ups.schema';

export class FollowUpsService {
  async listFollowUps(
    query: ListFollowUpsQuery,
    actorId: string,
    actorRole: Role,
  ): Promise<PaginatedResult<FollowUpDto>> {
    const pagination = parsePagination(query);
    
    // SALES_USER can only list their own follow-ups
    const scopedQuery = {
      ...query,
      ...(actorRole === Role.SALES_USER && { assignedUserId: actorId }),
    };

    const { followUps, total } = await followUpsRepository.findAll(scopedQuery, pagination);
    const meta = buildPaginationMeta(total, pagination);
    return { data: followUps, meta };
  }

  async getFollowUpById(id: string, actorId: string, actorRole: Role): Promise<FollowUpDto> {
    const followUp = await followUpsRepository.findById(id);
    if (!followUp) throw new NotFoundError('FollowUp');

    if (actorRole === Role.SALES_USER && followUp.assignedUserId !== actorId) {
      throw new ForbiddenError('You can only view your own assigned follow-ups');
    }

    return followUp;
  }

  async createFollowUp(input: CreateFollowUpInput, actorId: string, actorRole: Role): Promise<FollowUpDto> {
    // 1. Verify lead exists
    const lead = await prisma.lead.findFirst({
      where: { id: input.leadId, deletedAt: null },
    });
    if (!lead) throw new NotFoundError('Lead');

    // 2. Validate authorization scope
    if (actorRole === Role.SALES_USER) {
      // SALES_USER can only schedule follow-ups for leads assigned to them, and must assign it to themselves
      if (lead.assignedToId !== actorId) {
        throw new ForbiddenError('You can only schedule follow-ups for leads assigned to you');
      }
      if (input.assignedUserId !== actorId) {
        throw new ForbiddenError('You can only assign follow-ups to yourself');
      }
    }

    // 3. Validate followUpDate is in the future
    const parsedDate = new Date(input.followUpDate);
    if (parsedDate.getTime() <= Date.now()) {
      throw new BadRequestError('Follow-up date must be in the future');
    }

    // 4. Verify assignee user exists and is active
    const assignee = await prisma.user.findFirst({
      where: { id: input.assignedUserId, deletedAt: null, isActive: true },
    });
    if (!assignee) throw new NotFoundError('Assignee user');

    // 5. Create Follow-Up
    const followUp = await followUpsRepository.create(input);

    // 6. Log Lead Activity
    await this.logFollowUpActivity(
      followUp.leadId,
      actorId,
      ActivityType.TASK,
      'Follow-up Scheduled',
      `Scheduled follow-up with assignee ${assignee.firstName} ${assignee.lastName} for ${parsedDate.toLocaleString()}`,
      { followUpId: followUp.id },
    );

    // 7. Trigger in-app alerts
    await notificationsService.notifyFollowUpCreated({
      leadId: followUp.leadId,
      assignedUserId: followUp.assignedUserId,
      lead: { leadName: lead.leadName },
      followUpDate: parsedDate,
    });

    // 8. Notify that the follow-up is due (FOLLOW_UP_DUE alert at scheduling time)
    await notificationsService.notifyFollowUpDue({
      leadId: followUp.leadId,
      assignedUserId: followUp.assignedUserId,
      lead: { leadName: lead.leadName },
    });

    logger.info(`Follow-up created`, { followUpId: followUp.id, leadId: followUp.leadId, actorId });
    return followUp;
  }

  async updateFollowUp(
    id: string,
    input: UpdateFollowUpInput,
    actorId: string,
    actorRole: Role,
  ): Promise<FollowUpDto> {
    const existing = await followUpsRepository.findById(id);
    if (!existing) throw new NotFoundError('FollowUp');

    // SALES_USER can only update their own assigned follow-ups
    if (actorRole === Role.SALES_USER && existing.assignedUserId !== actorId) {
      throw new ForbiddenError('You can only update your own assigned follow-ups');
    }

    // If status is transitioning to COMPLETED
    if (input.status === 'COMPLETED' && existing.status !== 'COMPLETED') {
      await this.logFollowUpActivity(
        existing.leadId,
        actorId,
        ActivityType.TASK,
        'Follow-up Completed',
        input.notes ?? 'Follow-up was marked completed.',
        { followUpId: id },
      );

      await notificationsService.notifyFollowUpCompleted({
        leadId: existing.leadId,
        assignedUserId: existing.assignedUserId,
        lead: { leadName: existing.lead.leadName },
      });
    }

    // If rescheduled (date is changing)
    if (input.followUpDate && new Date(input.followUpDate).getTime() !== new Date(existing.followUpDate).getTime()) {
      const newDate = new Date(input.followUpDate);
      if (newDate.getTime() <= Date.now()) {
        throw new BadRequestError('New follow-up date must be in the future');
      }

      await this.logFollowUpActivity(
        existing.leadId,
        actorId,
        ActivityType.TASK,
        'Follow-up Rescheduled',
        `Follow-up rescheduled from ${new Date(existing.followUpDate).toLocaleString()} to ${newDate.toLocaleString()}. Reason: ${input.notes ?? 'None provided'}`,
        { followUpId: id, oldDate: existing.followUpDate, newDate: input.followUpDate },
      );
    }

    const updated = await followUpsRepository.update(id, input);
    logger.info(`Follow-up updated`, { followUpId: id, actorId });
    return updated;
  }

  /**
   * Mark a single follow-up as MISSED.
   * Intended to be called by the automated missed-follow-up detection job,
   * but can also be invoked directly when needed.
   */
  async markFollowUpMissed(followUpId: string): Promise<FollowUpDto> {
    const followUp = await followUpsRepository.findById(followUpId);
    if (!followUp) throw new NotFoundError('FollowUp');

    // Only PENDING follow-ups can transition to MISSED
    if (followUp.status !== 'PENDING') {
      return followUp; // Already resolved – nothing to do
    }

    // 1. Persist status change
    const updated = await followUpsRepository.update(followUpId, { status: 'MISSED' });

    // 2. Send in-app notification to the assigned user
    await notificationsService.notifyFollowUpMissed({
      leadId: updated.leadId,
      assignedUserId: updated.assignedUserId,
      lead: { leadName: updated.lead.leadName },
    });

    // 3. Log lead activity (use SYSTEM actor id derived from the follow-up's own record)
    await this.logFollowUpActivity(
      updated.leadId,
      updated.assignedUserId, // closest proxy for actor when called from a background job
      ActivityType.SYSTEM,
      'Follow-up Missed',
      `Follow-up scheduled for ${new Date(followUp.followUpDate).toLocaleString()} was not completed and has been automatically marked as missed.`,
      { followUpId },
    );

    logger.info(`Follow-up marked as MISSED`, { followUpId, leadId: updated.leadId });
    return updated;
  }

  async deleteFollowUp(id: string, actorId: string, actorRole: Role): Promise<void> {
    const existing = await followUpsRepository.findById(id);
    if (!existing) throw new NotFoundError('FollowUp');

    // Only Admin+ can delete followups
    if (actorRole === Role.SALES_USER) {
      throw new ForbiddenError('Insufficient permissions to delete follow-ups');
    }

    await followUpsRepository.softDelete(id);

    await this.logFollowUpActivity(
      existing.leadId,
      actorId,
      ActivityType.SYSTEM,
      'Follow-up Deleted',
      'Scheduled follow-up was removed from the lead.',
      { followUpId: id },
      true,
    );

    logger.info(`Follow-up soft-deleted`, { followUpId: id, actorId });
  }

  private async logFollowUpActivity(
    leadId: string,
    createdById: string,
    type: ActivityType,
    title: string,
    description: string,
    metadata: Record<string, unknown>,
    isInternal = false,
  ): Promise<void> {
    try {
      await leadActivitiesRepository.create({
        leadId,
        createdById,
        type,
        title,
        description,
        metadata,
        isInternal,
      });
    } catch (error) {
      logger.error('Failed to write lead activity log', { error, leadId, title });
    }
  }
}

export const followUpsService = new FollowUpsService();
