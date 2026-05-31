import { Prisma } from '@prisma/client';
import { prisma } from '../../shared/prisma.client';
import { CampaignQueryInput } from './campaigns.schema';

export class CampaignsRepository {
  async create(data: Prisma.CampaignCreateInput) {
    return prisma.campaign.create({
      data,
    });
  }

  async findById(id: string) {
    return prisma.campaign.findFirst({
      where: {
        id,
        deletedAt: null,
      },
    });
  }

  async findByName(name: string) {
    return prisma.campaign.findFirst({
      where: {
        name: {
          equals: name,
          mode: 'insensitive',
        },
        deletedAt: null,
      },
    });
  }

  async update(id: string, data: Prisma.CampaignUpdateInput) {
    return prisma.campaign.update({
      where: { id },
      data,
    });
  }

  async softDelete(id: string) {
    return prisma.campaign.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  async findAll(query: CampaignQueryInput) {
    const { page, limit, search, status, sortBy, sortOrder } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.CampaignWhereInput = {
      deletedAt: null,
    };

    if (search) {
      where.name = { contains: search, mode: 'insensitive' };
    }

    if (status) {
      where.status = status;
    }

    const [data, total] = await Promise.all([
      prisma.campaign.findMany({
        where,
        skip,
        take: limit,
        orderBy: {
          [sortBy]: sortOrder,
        },
      }),
      prisma.campaign.count({ where }),
    ]);

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getCampaignStats(id: string) {
    // Basic stats showing how many leads are attached to the campaign
    const leadCount = await prisma.lead.count({
      where: {
        campaignId: id,
        deletedAt: null,
      },
    });
    return { leadCount };
  }
}

export const campaignsRepository = new CampaignsRepository();
