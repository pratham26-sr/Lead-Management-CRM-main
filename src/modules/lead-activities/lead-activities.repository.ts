import { Prisma } from '@prisma/client';

import { prisma } from '../../shared/prisma.client';
import { PaginationOptions } from '../../core/types/pagination';
import { CreateActivityInput, UpdateActivityInput, ListActivitiesQuery } from './lead-activities.schema';

const activityWithRelations = {
  id: true,
  leadId: true,
  type: true,
  title: true,
  description: true,
  metadata: true,
  scheduledAt: true,
  completedAt: true,
  durationMin: true,
  isInternal: true,
  createdAt: true,
  updatedAt: true,
  createdBy: {
    select: { id: true, firstName: true, lastName: true, avatarUrl: true },
  },
} satisfies Prisma.LeadActivitySelect;

export type ActivityDto = Prisma.LeadActivityGetPayload<{ select: typeof activityWithRelations }>;

export class LeadActivitiesRepository {
  async findByLeadId(
    leadId: string,
    query: ListActivitiesQuery,
    pagination: PaginationOptions,
    includeInternal = true,
  ): Promise<{ activities: ActivityDto[]; total: number }> {
    const where: Prisma.LeadActivityWhereInput = {
      leadId,
      deletedAt: null,
      ...(query.type && { type: query.type }),
      ...(!includeInternal && { isInternal: false }),
      ...(query.isInternal !== undefined && { isInternal: query.isInternal }),
    };

    const [activities, total] = await Promise.all([
      prisma.leadActivity.findMany({
        where,
        select: activityWithRelations,
        skip: pagination.skip,
        take: pagination.limit,
        orderBy: { createdAt: query.sortOrder },
      }),
      prisma.leadActivity.count({ where }),
    ]);

    return { activities, total };
  }

  async findById(id: string): Promise<ActivityDto | null> {
    return prisma.leadActivity.findFirst({
      where: { id, deletedAt: null },
      select: activityWithRelations,
    });
  }

  async create(
    data: CreateActivityInput & { leadId: string; createdById: string },
  ): Promise<ActivityDto> {
    return prisma.leadActivity.create({
      data: {
        ...data,
        scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : null,
        completedAt: data.completedAt ? new Date(data.completedAt) : null,
        metadata: data.metadata as Prisma.InputJsonValue ?? Prisma.JsonNull,
      },
      select: activityWithRelations,
    });
  }

  async update(id: string, data: UpdateActivityInput): Promise<ActivityDto> {
    return prisma.leadActivity.update({
      where: { id },
      data: {
        ...data,
        ...(data.scheduledAt !== undefined && {
          scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : null,
        }),
        ...(data.completedAt !== undefined && {
          completedAt: data.completedAt ? new Date(data.completedAt) : null,
        }),
      },
      select: activityWithRelations,
    });
  }

  async softDelete(id: string): Promise<void> {
    await prisma.leadActivity.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }
}

export const leadActivitiesRepository = new LeadActivitiesRepository();
