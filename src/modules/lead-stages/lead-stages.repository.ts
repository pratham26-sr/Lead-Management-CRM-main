import { Prisma } from '@prisma/client';

import { prisma } from '../../shared/prisma.client';
import { PaginationOptions } from '../../core/types/pagination';
import {
  CreateLeadStageInput,
  UpdateLeadStageInput,
  ListLeadStagesQuery,
} from './lead-stages.schema';

// Select shape for LeadStage DTO
const leadStageSelect = {
  id: true,
  name: true,
  sequence: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  _count: {
    select: { leads: true, history: true },
  },
} satisfies Prisma.LeadStageSelect;

export type LeadStageDto = Prisma.LeadStageGetPayload<{ select: typeof leadStageSelect }>;

export class LeadStagesRepository {
  async findAll(
    query: ListLeadStagesQuery,
    pagination: PaginationOptions,
  ): Promise<{ stages: LeadStageDto[]; total: number }> {
    const where: Prisma.LeadStageWhereInput = {
      deletedAt: null,
      ...(query.search && {
        name: { contains: query.search, mode: 'insensitive' },
      }),
      ...(query.isActive !== undefined && { isActive: query.isActive }),
    };

    const [stages, total] = await Promise.all([
      prisma.leadStage.findMany({
        where,
        select: leadStageSelect,
        skip: pagination.skip,
        take: pagination.limit,
        orderBy: { [query.sortBy]: query.sortOrder },
      }),
      prisma.leadStage.count({ where }),
    ]);

    return { stages, total };
  }

  async findById(id: string): Promise<LeadStageDto | null> {
    return prisma.leadStage.findFirst({
      where: { id, deletedAt: null },
      select: leadStageSelect,
    });
  }

  async findByName(name: string): Promise<LeadStageDto | null> {
    return prisma.leadStage.findFirst({
      where: { name, deletedAt: null },
      select: leadStageSelect,
    });
  }

  async create(data: CreateLeadStageInput): Promise<LeadStageDto> {
    return prisma.leadStage.create({
      data: {
        name: data.name,
        sequence: data.sequence,
      },
      select: leadStageSelect,
    });
  }

  async update(id: string, data: UpdateLeadStageInput): Promise<LeadStageDto> {
    return prisma.leadStage.update({
      where: { id },
      data,
      select: leadStageSelect,
    });
  }

  async toggleActive(id: string, isActive: boolean): Promise<LeadStageDto> {
    return prisma.leadStage.update({
      where: { id },
      data: { isActive },
      select: leadStageSelect,
    });
  }

  /**
   * Batch update sequence values in a single transaction.
   */
  async reorder(stages: Array<{ id: string; sequence: number }>): Promise<void> {
    await prisma.$transaction(
      stages.map((s) =>
        prisma.leadStage.update({
          where: { id: s.id },
          data: { sequence: s.sequence },
        }),
      ),
    );
  }

  async softDelete(id: string): Promise<void> {
    await prisma.leadStage.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    });
  }

  async exists(id: string): Promise<boolean> {
    const count = await prisma.leadStage.count({ where: { id, deletedAt: null } });
    return count > 0;
  }
}

export const leadStagesRepository = new LeadStagesRepository();
