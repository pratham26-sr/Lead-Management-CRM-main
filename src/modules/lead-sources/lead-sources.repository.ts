import { Prisma } from '@prisma/client';

import { prisma } from '../../shared/prisma.client';
import { PaginationOptions } from '../../core/types/pagination';
import {
  CreateLeadSourceInput,
  UpdateLeadSourceInput,
  ListLeadSourcesQuery,
} from './lead-sources.schema';

// Select shape for LeadSource DTO
const leadSourceSelect = {
  id: true,
  name: true,
  description: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  _count: {
    select: { leads: true },
  },
} satisfies Prisma.LeadSourceSelect;

export type LeadSourceDto = Prisma.LeadSourceGetPayload<{ select: typeof leadSourceSelect }>;

export class LeadSourcesRepository {
  async findAll(
    query: ListLeadSourcesQuery,
    pagination: PaginationOptions,
  ): Promise<{ sources: LeadSourceDto[]; total: number }> {
    const where: Prisma.LeadSourceWhereInput = {
      deletedAt: null,
      ...(query.search && {
        name: { contains: query.search, mode: 'insensitive' },
      }),
      ...(query.isActive !== undefined && { isActive: query.isActive }),
    };

    const [sources, total] = await Promise.all([
      prisma.leadSource.findMany({
        where,
        select: leadSourceSelect,
        skip: pagination.skip,
        take: pagination.limit,
        orderBy: { [query.sortBy]: query.sortOrder },
      }),
      prisma.leadSource.count({ where }),
    ]);

    return { sources, total };
  }

  async findById(id: string): Promise<LeadSourceDto | null> {
    return prisma.leadSource.findFirst({
      where: { id, deletedAt: null },
      select: leadSourceSelect,
    });
  }

  async findByName(name: string): Promise<LeadSourceDto | null> {
    return prisma.leadSource.findFirst({
      where: { name, deletedAt: null },
      select: leadSourceSelect,
    });
  }

  async create(data: CreateLeadSourceInput): Promise<LeadSourceDto> {
    return prisma.leadSource.create({
      data: {
        name: data.name,
        description: data.description,
      },
      select: leadSourceSelect,
    });
  }

  async update(id: string, data: UpdateLeadSourceInput): Promise<LeadSourceDto> {
    return prisma.leadSource.update({
      where: { id },
      data,
      select: leadSourceSelect,
    });
  }

  async toggleActive(id: string, isActive: boolean): Promise<LeadSourceDto> {
    return prisma.leadSource.update({
      where: { id },
      data: { isActive },
      select: leadSourceSelect,
    });
  }

  async softDelete(id: string): Promise<void> {
    await prisma.leadSource.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    });
  }

  async exists(id: string): Promise<boolean> {
    const count = await prisma.leadSource.count({ where: { id, deletedAt: null } });
    return count > 0;
  }
}

export const leadSourcesRepository = new LeadSourcesRepository();
