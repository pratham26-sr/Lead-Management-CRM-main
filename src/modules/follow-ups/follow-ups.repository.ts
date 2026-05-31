import { Prisma } from '@prisma/client';

import { prisma } from '../../shared/prisma.client';
import { PaginationOptions } from '../../core/types/pagination';
import { CreateFollowUpInput, UpdateFollowUpInput, ListFollowUpsQuery } from './follow-ups.schema';

const followUpWithRelations = {
  id: true,
  leadId: true,
  assignedUserId: true,
  followUpDate: true,
  notes: true,
  status: true,
  createdAt: true,
  updatedAt: true,
  lead: {
    select: { id: true, leadName: true, companyName: true, mobileNumber: true },
  },
  assignedUser: {
    select: { id: true, firstName: true, lastName: true, email: true },
  },
} satisfies Prisma.FollowUpSelect;

export type FollowUpDto = Prisma.FollowUpGetPayload<{ select: typeof followUpWithRelations }>;

export class FollowUpsRepository {
  async findAll(
    query: ListFollowUpsQuery,
    pagination: PaginationOptions,
  ): Promise<{ followUps: FollowUpDto[]; total: number }> {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);

    const where: Prisma.FollowUpWhereInput = {
      deletedAt: null,
      ...(query.leadId && { leadId: query.leadId }),
      ...(query.assignedUserId && { assignedUserId: query.assignedUserId }),
      ...(query.status && { status: query.status }),
      ...(query.dueToday && {
        followUpDate: {
          gte: startOfToday,
          lte: endOfToday,
        },
      }),
    };

    const [followUps, total] = await Promise.all([
      prisma.followUp.findMany({
        where,
        select: followUpWithRelations,
        skip: pagination.skip,
        take: pagination.limit,
        orderBy: { [query.sortBy]: query.sortOrder },
      }),
      prisma.followUp.count({ where }),
    ]);

    return { followUps, total };
  }

  async findById(id: string): Promise<FollowUpDto | null> {
    return prisma.followUp.findFirst({
      where: { id, deletedAt: null },
      select: followUpWithRelations,
    });
  }

  async create(data: CreateFollowUpInput): Promise<FollowUpDto> {
    return prisma.followUp.create({
      data: {
        leadId: data.leadId,
        assignedUserId: data.assignedUserId,
        followUpDate: new Date(data.followUpDate),
        notes: data.notes ?? null,
      },
      select: followUpWithRelations,
    });
  }

  async update(id: string, data: UpdateFollowUpInput): Promise<FollowUpDto> {
    return prisma.followUp.update({
      where: { id },
      data: {
        ...(data.followUpDate && { followUpDate: new Date(data.followUpDate) }),
        ...(data.status && { status: data.status }),
        ...(data.notes !== undefined && { notes: data.notes }),
      },
      select: followUpWithRelations,
    });
  }

  async softDelete(id: string): Promise<void> {
    await prisma.followUp.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async softDeleteManyByLeadId(leadId: string): Promise<void> {
    await prisma.followUp.updateMany({
      where: { leadId, deletedAt: null },
      data: { deletedAt: new Date() },
    });
  }

  /**
   * Find all non-deleted follow-ups that are still PENDING but whose followUpDate
   * is in the past (overdue).  Used by the missed-follow-up detection job.
   */
  async findOverduePending(): Promise<FollowUpDto[]> {
    return prisma.followUp.findMany({
      where: {
        deletedAt: null,
        status: 'PENDING',
        followUpDate: { lt: new Date() },
      },
      select: followUpWithRelations,
    });
  }
}

export const followUpsRepository = new FollowUpsRepository();
