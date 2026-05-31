import { Prisma } from '@prisma/client';

import { prisma } from '../../shared/prisma.client';
import { PaginationOptions } from '../../core/types/pagination';
import {
  CreateLeadInput,
  UpdateLeadInput,
  ListLeadsQuery,
} from './leads.schema';

// Full lead with relations
const leadWithRelations = {
  id: true,
  title: true, // legacy
  leadName: true,
  companyName: true,
  mobileNumber: true,
  alternateMobileNumber: true,
  email: true,
  city: true,
  state: true,
  country: true,
  businessType: true,
  requirementType: true,
  currentProcess: true,
  budget: true,
  timeline: true,
  expectedCloseDate: true,
  remarks: true,
  description: true, // legacy
  qualificationStatus: true,
  aiCallStatus: true,
  priority: true,
  createdAt: true,
  updatedAt: true,
  assignedTo: {
    select: { id: true, firstName: true, lastName: true, email: true, avatarUrl: true },
  },
  createdBy: {
    select: { id: true, firstName: true, lastName: true, email: true },
  },
  campaign: {
    select: { id: true, name: true }
  },
  leadSource: {
    select: { id: true, name: true }
  },
  leadStage: {
    select: { id: true, name: true }
  },
  tags: {
    select: { id: true, tag: true },
  },
  _count: {
    select: { activities: true, documents: true },
  },
} satisfies Prisma.LeadSelect;

export type LeadDto = Prisma.LeadGetPayload<{ select: typeof leadWithRelations }>;

export class LeadsRepository {
  async findAll(
    query: ListLeadsQuery,
    pagination: PaginationOptions,
    scopedUserId?: string, // If set, only return leads for this user
  ): Promise<{ leads: LeadDto[]; total: number }> {
    const tagFilter = query.tags
      ? query.tags.split(',').map((t) => t.trim()).filter(Boolean)
      : undefined;

    const where: Prisma.LeadWhereInput = {
      deletedAt: null,
      ...(scopedUserId && { assignedToId: scopedUserId }),
      ...(query.search && {
        OR: [
          { leadName: { contains: query.search, mode: 'insensitive' } },
          { companyName: { contains: query.search, mode: 'insensitive' } },
          { email: { contains: query.search, mode: 'insensitive' } },
          { mobileNumber: { contains: query.search, mode: 'insensitive' } },
        ],
      }),
      ...(query.qualificationStatus && { qualificationStatus: query.qualificationStatus }),
      ...(query.aiCallStatus && { aiCallStatus: query.aiCallStatus }),
      ...(query.priority && { priority: query.priority }),
      ...(query.assignedToId && { assignedToId: query.assignedToId }),
      ...(query.createdById && { createdById: query.createdById }),
      ...(query.campaignId && { campaignId: query.campaignId }),
      ...(query.leadSourceId && { leadSourceId: query.leadSourceId }),
      ...(query.leadStageId && { leadStageId: query.leadStageId }),
      ...(query.country && { country: { contains: query.country, mode: 'insensitive' } }),
      ...(query.minValue !== undefined && {
        budget: { gte: query.minValue },
      }),
      ...(query.maxValue !== undefined && {
        budget: { lte: query.maxValue },
      }),
      ...(tagFilter?.length && {
        tags: { some: { tag: { in: tagFilter } } },
      }),
    };

    const [leads, total] = await Promise.all([
      prisma.lead.findMany({
        where,
        select: leadWithRelations,
        skip: pagination.skip,
        take: pagination.limit,
        orderBy: { [query.sortBy]: query.sortOrder },
      }),
      prisma.lead.count({ where }),
    ]);

    return { leads, total };
  }

  async findById(id: string): Promise<LeadDto | null> {
    return prisma.lead.findFirst({
      where: { id, deletedAt: null },
      select: leadWithRelations,
    });
  }

  async findByMobile(mobileNumber: string): Promise<LeadDto | null> {
    return prisma.lead.findFirst({
      where: { mobileNumber, deletedAt: null },
      select: leadWithRelations,
    });
  }

  async create(data: CreateLeadInput & { createdById: string }): Promise<LeadDto> {
    const { tags, campaignName, ...leadData } = data;

    return prisma.lead.create({
      data: {
        ...leadData,
        budget: leadData.budget ?? null,
        expectedCloseDate: leadData.expectedCloseDate
          ? new Date(leadData.expectedCloseDate)
          : null,
        tags: {
          create: tags?.map((tag) => ({ tag })) ?? [],
        },
      },
      select: leadWithRelations,
    });
  }

  async update(id: string, data: UpdateLeadInput): Promise<LeadDto> {
    const { campaignName, ...updateFields } = data;
    const updateData: Prisma.LeadUpdateInput = {
      ...updateFields,
      ...(data.expectedCloseDate !== undefined && {
        expectedCloseDate: data.expectedCloseDate ? new Date(data.expectedCloseDate) : null,
      }),
    };

    return prisma.lead.update({
      where: { id },
      data: updateData,
      select: leadWithRelations,
    });
  }

  async assignTo(id: string, assignedToId: string | null): Promise<LeadDto> {
    return prisma.lead.update({
      where: { id },
      data: { assignedToId },
      select: leadWithRelations,
    });
  }

  async updateTags(id: string, tags: string[]): Promise<LeadDto> {
    return prisma.lead.update({
      where: { id },
      data: {
        tags: {
          deleteMany: {},
          create: tags.map((tag) => ({ tag })),
        },
      },
      select: leadWithRelations,
    });
  }

  async softDelete(id: string): Promise<void> {
    await prisma.lead.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async exists(id: string): Promise<boolean> {
    const count = await prisma.lead.count({ where: { id, deletedAt: null } });
    return count > 0;
  }

  async belongsToUser(leadId: string, userId: string): Promise<boolean> {
    const count = await prisma.lead.count({
      where: { id: leadId, assignedToId: userId, deletedAt: null },
    });
    return count > 0;
  }

  async getPipelineStats(): Promise<{
    totalBudget: number;
    stageDistribution: Array<{
      stageId: string;
      stageName: string;
      count: number;
      totalBudget: number;
    }>;
  }> {
    // Get all active lead stages ordered by sequence
    const stages = await prisma.leadStage.findMany({
      where: { deletedAt: null, isActive: true },
      orderBy: { sequence: 'asc' },
    });

    // Aggregate leads by stage
    const aggregations = await prisma.lead.groupBy({
      by: ['leadStageId'],
      where: { deletedAt: null },
      _count: { _all: true },
      _sum: { budget: true },
    });

    const totalBudget = aggregations.reduce((sum, agg) => sum + Number(agg._sum.budget ?? 0), 0);

    const stageDistribution = stages.map((stage) => {
      const agg = aggregations.find(a => a.leadStageId === stage.id);
      return {
        stageId: stage.id,
        stageName: stage.name,
        count: agg ? agg._count._all : 0,
        totalBudget: agg ? Number(agg._sum.budget ?? 0) : 0,
      };
    });

    return { totalBudget, stageDistribution };
  }
}

export const leadsRepository = new LeadsRepository();
