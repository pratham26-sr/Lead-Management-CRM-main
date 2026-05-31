import { Role } from '@prisma/client';

import { ForbiddenError, NotFoundError } from '../../core/errors/HttpErrors';
import { parsePagination, buildPaginationMeta } from '../../core/utils/paginate';
import { PaginatedResult } from '../../core/types/pagination';
import { leadsRepository } from '../leads/leads.repository';
import { leadActivitiesRepository, ActivityDto } from './lead-activities.repository';
import { CreateActivityInput, UpdateActivityInput, ListActivitiesQuery } from './lead-activities.schema';

export class LeadActivitiesService {
  /**
   * Get the activity timeline for a lead.
   * SALES_USER cannot see internal notes unless they are the assignee.
   */
  async getTimeline(
    leadId: string,
    query: ListActivitiesQuery,
    actorId: string,
    actorRole: Role,
  ): Promise<PaginatedResult<ActivityDto>> {
    const lead = await leadsRepository.findById(leadId);
    if (!lead) throw new NotFoundError('Lead');

    // SALES_USER restricted to assigned leads
    if (actorRole === Role.SALES_USER && lead.assignedTo?.id !== actorId) {
      throw new ForbiddenError('Access denied to this lead');
    }

    // SALES_USER cannot see internal notes unless they're the assignee
    const includeInternal =
      actorRole !== Role.SALES_USER || lead.assignedTo?.id === actorId;

    const pagination = parsePagination(query);
    const { activities, total } = await leadActivitiesRepository.findByLeadId(
      leadId,
      query,
      pagination,
      includeInternal,
    );
    const meta = buildPaginationMeta(total, pagination);
    return { data: activities, meta };
  }

  /**
   * Add an activity to the lead timeline.
   */
  async addActivity(
    leadId: string,
    input: CreateActivityInput,
    actorId: string,
    actorRole: Role,
  ): Promise<ActivityDto> {
    const lead = await leadsRepository.findById(leadId);
    if (!lead) throw new NotFoundError('Lead');

    // SALES_USER can only add to their own assigned leads
    if (actorRole === Role.SALES_USER && lead.assignedTo?.id !== actorId) {
      throw new ForbiddenError('You can only add activities to your assigned leads');
    }

    // SALES_USER cannot create internal notes
    if (input.isInternal && actorRole === Role.SALES_USER) {
      throw new ForbiddenError('Sales users cannot create internal notes');
    }

    return leadActivitiesRepository.create({ ...input, leadId, createdById: actorId });
  }

  /**
   * Update an activity (creator only, or ADMIN+).
   */
  async updateActivity(
    activityId: string,
    input: UpdateActivityInput,
    actorId: string,
    actorRole: Role,
  ): Promise<ActivityDto> {
    const activity = await leadActivitiesRepository.findById(activityId);
    if (!activity) throw new NotFoundError('Activity');

    const isCreator = activity.createdBy.id === actorId;
    const isAdmin = (([Role.SUPER_ADMIN, Role.ADMIN]) as Role[]).includes(actorRole);

    if (!isCreator && !isAdmin) {
      throw new ForbiddenError('You can only edit your own activities');
    }

    return leadActivitiesRepository.update(activityId, input);
  }

  /**
   * Delete an activity.
   */
  async deleteActivity(activityId: string, actorId: string, actorRole: Role): Promise<void> {
    const activity = await leadActivitiesRepository.findById(activityId);
    if (!activity) throw new NotFoundError('Activity');

    const isCreator = activity.createdBy.id === actorId;
    const isAdmin = (([Role.SUPER_ADMIN, Role.ADMIN]) as Role[]).includes(actorRole);

    if (!isCreator && !isAdmin) {
      throw new ForbiddenError('You can only delete your own activities');
    }

    await leadActivitiesRepository.softDelete(activityId);
  }
}

export const leadActivitiesService = new LeadActivitiesService();
