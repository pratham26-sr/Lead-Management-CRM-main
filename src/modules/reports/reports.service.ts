import { Prisma, Role } from '@prisma/client';
import { prisma } from '../../shared/prisma.client';

export interface DashboardKPIs {
  totalLeads: number;
  activeCampaigns?: number;
  followUpsDueToday?: number;
  upcomingFollowUps?: number;
  totalUsers?: number;
  activeUsers?: number;
  leadSourcesCount?: number;
  // Extended KPIs
  newLeadsToday?: number;
  qualifiedLeads?: number;
  disqualifiedLeads?: number;
  convertedLeads?: number;
  lostLeads?: number;
  assignedToSales?: number;
  // AI feature placeholders — returns 0 until AI module is built
  aiCallsPending?: number;
  aiCallsCompleted?: number;
  aiSuccessRate?: number;
}

export interface DashboardKPIFilters {
  startDate?: Date;
  endDate?: Date;
  leadSourceId?: string;
  assignedUserId?: string;
  campaignId?: string;
}

export class ReportsService {
  async getDashboardKPIs(
    user: { id: string; role: Role },
    filters: DashboardKPIFilters = {}
  ): Promise<DashboardKPIs> {
    const isSuperAdmin = user.role === Role.SUPER_ADMIN;
    const isAdmin = user.role === Role.ADMIN;
    const isSalesUser = user.role === Role.SALES_USER;

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);

    // Common WHERE clause for leads based on role
    const leadWhere: Prisma.LeadWhereInput = { deletedAt: null };
    if (isSalesUser) {
      leadWhere.assignedToId = user.id;
    }

    // Apply optional filters
    if (filters.leadSourceId) leadWhere.leadSourceId = filters.leadSourceId;
    if (filters.assignedUserId && !isSalesUser) leadWhere.assignedToId = filters.assignedUserId;
    if (filters.campaignId) leadWhere.campaignId = filters.campaignId;
    if (filters.startDate || filters.endDate) {
      leadWhere.createdAt = {
        ...(filters.startDate && { gte: filters.startDate }),
        ...(filters.endDate && { lte: filters.endDate }),
      };
    }

    // Common WHERE clause for follow-ups
    const followUpWhere: Prisma.FollowUpWhereInput = { deletedAt: null, status: 'PENDING' };
    if (isSalesUser) {
      followUpWhere.assignedUserId = user.id;
    }

    // Shared extended KPI queries (all roles get these)
    const [
      newLeadsToday,
      qualifiedLeads,
      disqualifiedLeads,
    ] = await Promise.all([
      prisma.lead.count({
        where: {
          ...leadWhere,
          createdAt: { gte: startOfToday, lte: endOfToday },
        },
      }),
      prisma.lead.count({
        where: { ...leadWhere, qualificationStatus: 'QUALIFIED' },
      }),
      prisma.lead.count({
        where: { ...leadWhere, qualificationStatus: 'NOT_QUALIFIED' },
      }),
    ]);

    // Stage-based counts via findMany on LeadStage (join approach via lead count)
    const [convertedCount, lostCount, assignedToSalesCount] = await Promise.all([
      prisma.lead.count({
        where: { ...leadWhere, leadStage: { name: 'Converted' } },
      }),
      prisma.lead.count({
        where: { ...leadWhere, leadStage: { name: 'Lost' } },
      }),
      prisma.lead.count({
        where: { ...leadWhere, leadStage: { name: 'Assigned to Sales' } },
      }),
    ]);

    const extendedKpis = {
      newLeadsToday,
      qualifiedLeads,
      disqualifiedLeads,
      convertedLeads: convertedCount,
      lostLeads: lostCount,
      assignedToSales: assignedToSalesCount,
      // AI feature placeholders — returns 0 until AI module is built
      aiCallsPending: 0,
      aiCallsCompleted: 0,
      aiSuccessRate: 0,
    };

    if (isSuperAdmin) {
      // Super Admin KPI Requirements
      const [
        totalLeads,
        totalUsers,
        activeUsers,
        totalCampaigns,
        leadSourcesCount,
      ] = await Promise.all([
        prisma.lead.count({ where: leadWhere }),
        prisma.user.count({ where: { deletedAt: null } }),
        prisma.user.count({ where: { deletedAt: null, isActive: true } }),
        prisma.campaign.count({ where: { deletedAt: null } }),
        prisma.leadSource.count({ where: { deletedAt: null } }),
      ]);

      return {
        totalLeads,
        totalUsers,
        activeUsers,
        activeCampaigns: totalCampaigns,
        leadSourcesCount,
        ...extendedKpis,
      };
    } else if (isAdmin) {
      // Admin KPI Requirements
      const [
        totalLeads,
        activeCampaigns,
        followUpsDueToday,
      ] = await Promise.all([
        prisma.lead.count({ where: leadWhere }),
        prisma.campaign.count({ where: { deletedAt: null, status: 'ACTIVE' } }),
        prisma.followUp.count({
          where: {
            ...followUpWhere,
            followUpDate: { gte: startOfToday, lte: endOfToday },
          },
        }),
      ]);

      return {
        totalLeads,
        activeCampaigns,
        followUpsDueToday,
        ...extendedKpis,
      };
    } else {
      // Sales User KPI Requirements
      const [
        totalLeads,
        followUpsDueToday,
        upcomingFollowUpsCount,
      ] = await Promise.all([
        prisma.lead.count({ where: leadWhere }),
        prisma.followUp.count({
          where: {
            ...followUpWhere,
            followUpDate: { gte: startOfToday, lte: endOfToday },
          },
        }),
        // "upcoming" = PENDING and followUpDate >= start of today (excludes overdue items before today)
        prisma.followUp.count({
          where: {
            ...followUpWhere,
            followUpDate: { gte: startOfToday },
          },
        }),
      ]);

      return {
        totalLeads,
        followUpsDueToday,
        // upcoming excludes today's due items to show only future pending
        upcomingFollowUps: Math.max(0, upcomingFollowUpsCount - followUpsDueToday),
        ...extendedKpis,
      };
    }
  }

  async getCampaignReport(user: { id: string; role: Role }, filters: { startDate?: Date; endDate?: Date }) {
    const baseWhere: Prisma.LeadWhereInput = { deletedAt: null };
    if (user.role === Role.SALES_USER) {
      baseWhere.assignedToId = user.id;
    }
    if (filters.startDate || filters.endDate) {
      baseWhere.createdAt = {
        ...(filters.startDate && { gte: filters.startDate }),
        ...(filters.endDate && { lte: filters.endDate }),
      };
    }

    const campaigns = await prisma.campaign.findMany({
      where: { deletedAt: null },
      select: { id: true, name: true, status: true },
    });

    const aggregations = await prisma.lead.groupBy({
      by: ['campaignId'],
      where: baseWhere,
      _count: { _all: true },
      _sum: { budget: true },
    });

    return campaigns.map(camp => {
      const agg = aggregations.find(a => a.campaignId === camp.id);
      return {
        campaignId: camp.id,
        campaignName: camp.name,
        status: camp.status,
        totalLeads: agg ? agg._count._all : 0,
        totalPipelineValue: agg ? Number(agg._sum.budget ?? 0) : 0,
      };
    });
  }

  async getSourceReport(user: { id: string; role: Role }, filters: { startDate?: Date; endDate?: Date }) {
    const baseWhere: Prisma.LeadWhereInput = { deletedAt: null };
    if (user.role === Role.SALES_USER) {
      baseWhere.assignedToId = user.id;
    }
    if (filters.startDate || filters.endDate) {
      baseWhere.createdAt = {
        ...(filters.startDate && { gte: filters.startDate }),
        ...(filters.endDate && { lte: filters.endDate }),
      };
    }

    const sources = await prisma.leadSource.findMany({
      where: { deletedAt: null },
      select: { id: true, name: true },
    });

    const aggregations = await prisma.lead.groupBy({
      by: ['leadSourceId', 'qualificationStatus'],
      where: baseWhere,
      _count: { _all: true },
    });

    return sources.map(source => {
      const sourceAggs = aggregations.filter(a => a.leadSourceId === source.id);
      const totalLeads = sourceAggs.reduce((sum, a) => sum + a._count._all, 0);
      const qualified = sourceAggs
        .filter(a => a.qualificationStatus === 'QUALIFIED')
        .reduce((sum, a) => sum + a._count._all, 0);

      return {
        sourceId: source.id,
        sourceName: source.name,
        totalLeads,
        qualifiedLeads: qualified,
      };
    });
  }

  async getStageReport(user: { id: string; role: Role }, filters: { startDate?: Date; endDate?: Date }) {
    const baseWhere: Prisma.LeadWhereInput = { deletedAt: null };
    if (user.role === Role.SALES_USER) {
      baseWhere.assignedToId = user.id;
    }
    if (filters.startDate || filters.endDate) {
      baseWhere.createdAt = {
        ...(filters.startDate && { gte: filters.startDate }),
        ...(filters.endDate && { lte: filters.endDate }),
      };
    }

    const stages = await prisma.leadStage.findMany({
      where: { deletedAt: null, isActive: true },
      orderBy: { sequence: 'asc' },
      select: { id: true, name: true },
    });

    const aggregations = await prisma.lead.groupBy({
      by: ['leadStageId'],
      where: baseWhere,
      _count: { _all: true },
      _sum: { budget: true },
    });

    return stages.map(stage => {
      const agg = aggregations.find(a => a.leadStageId === stage.id);
      return {
        stageId: stage.id,
        stageName: stage.name,
        count: agg ? agg._count._all : 0,
        totalBudget: agg ? Number(agg._sum.budget ?? 0) : 0,
      };
    });
  }

  async getFollowUpReport(
    user: { id: string; role: Role },
    filters: { startDate?: Date; endDate?: Date; assignedUserId?: string }
  ) {
    const baseWhere: Prisma.FollowUpWhereInput = { deletedAt: null };
    if (user.role === Role.SALES_USER) {
      baseWhere.assignedUserId = user.id;
    } else if (filters.assignedUserId) {
      baseWhere.assignedUserId = filters.assignedUserId;
    }

    if (filters.startDate || filters.endDate) {
      baseWhere.followUpDate = {
        ...(filters.startDate && { gte: filters.startDate }),
        ...(filters.endDate && { lte: filters.endDate }),
      };
    }

    // Compute start and end of today for splitting overdue vs upcoming
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const endOfToday = new Date();
    endOfToday.setHours(23, 59, 59, 999);

    // Three separate counts — no double-counting between overdue and upcoming
    const [overdueCount, upcomingTodayCount, totalPendingCount] = await Promise.all([
      // overdueCount: PENDING follow-ups with followUpDate BEFORE start of today
      prisma.followUp.count({
        where: {
          ...baseWhere,
          status: 'PENDING',
          followUpDate: { lt: startOfToday },
        },
      }),
      // upcomingTodayCount: PENDING follow-ups with followUpDate on today
      prisma.followUp.count({
        where: {
          ...baseWhere,
          status: 'PENDING',
          followUpDate: { gte: startOfToday, lte: endOfToday },
        },
      }),
      // totalPendingCount: all PENDING regardless of date
      prisma.followUp.count({
        where: {
          ...baseWhere,
          status: 'PENDING',
        },
      }),
    ]);

    // Non-pending counts via groupBy
    const aggregations = await prisma.followUp.groupBy({
      by: ['status'],
      where: { ...baseWhere, status: { not: 'PENDING' } },
      _count: { _all: true },
    });

    const report: Record<string, number> = {
      totalPending: totalPendingCount,
      overdueCount,
      upcomingTodayCount,
      COMPLETED: 0,
      MISSED: 0,
    };
    aggregations.forEach(agg => {
      if (agg.status) {
        report[agg.status] = agg._count._all;
      }
    });

    return report;
  }

  async getUserPerformanceReport(
    user: { id: string; role: Role },
    filters: { startDate?: Date; endDate?: Date; userId?: string }
  ) {
    // If SALES_USER, they can only see their own performance
    let targetUserId = filters.userId;
    if (user.role === Role.SALES_USER) {
      targetUserId = user.id;
    }

    const userWhere: Prisma.UserWhereInput = { deletedAt: null, isActive: true };
    if (targetUserId) {
      userWhere.id = targetUserId;
    } else if (user.role === Role.SALES_USER) {
      userWhere.id = user.id;
    }

    const users = await prisma.user.findMany({
      where: userWhere,
      select: { id: true, firstName: true, lastName: true, role: true },
    });

    const leadWhere: Prisma.LeadWhereInput = { deletedAt: null };
    if (filters.startDate || filters.endDate) {
      leadWhere.createdAt = {
        ...(filters.startDate && { gte: filters.startDate }),
        ...(filters.endDate && { lte: filters.endDate }),
      };
    }

    // STEP 4 FIX: Apply the same date filter to follow-up aggregation
    const followUpWhere: Prisma.FollowUpWhereInput = { deletedAt: null };
    if (filters.startDate || filters.endDate) {
      followUpWhere.followUpDate = {
        ...(filters.startDate && { gte: filters.startDate }),
        ...(filters.endDate && { lte: filters.endDate }),
      };
    }

    const [leadAggs, followUpAggs] = await Promise.all([
      prisma.lead.groupBy({
        by: ['assignedToId'],
        where: leadWhere,
        _count: { _all: true },
      }),
      prisma.followUp.groupBy({
        by: ['assignedUserId', 'status'],
        where: followUpWhere,
        _count: { _all: true },
      }),
    ]);

    return users.map(u => {
      const assignedLeads = leadAggs.find(a => a.assignedToId === u.id)?._count._all || 0;

      const userFollowUps = followUpAggs.filter(a => a.assignedUserId === u.id);
      const completedFollowUps = userFollowUps.find(a => a.status === 'COMPLETED')?._count._all || 0;

      return {
        userId: u.id,
        userName: `${u.firstName} ${u.lastName}`,
        role: u.role,
        leadsAssigned: assignedLeads,
        followUpsCompleted: completedFollowUps,
      };
    });
  }

  async getConversionReport(
    user: { id: string; role: Role },
    filters: { startDate?: Date; endDate?: Date; campaignId?: string; sourceId?: string }
  ) {
    const baseWhere: Prisma.LeadWhereInput = { deletedAt: null };
    if (user.role === Role.SALES_USER) {
      baseWhere.assignedToId = user.id;
    }
    if (filters.startDate || filters.endDate) {
      baseWhere.createdAt = {
        ...(filters.startDate && { gte: filters.startDate }),
        ...(filters.endDate && { lte: filters.endDate }),
      };
    }
    if (filters.campaignId) baseWhere.campaignId = filters.campaignId;
    if (filters.sourceId) baseWhere.leadSourceId = filters.sourceId;

    const aggregations = await prisma.lead.groupBy({
      by: ['qualificationStatus'],
      where: baseWhere,
      _count: { _all: true },
    });

    const report: Record<string, number> = { QUALIFIED: 0, NOT_QUALIFIED: 0, TOTAL: 0 };
    aggregations.forEach(agg => {
      report.TOTAL += agg._count._all;
      if (agg.qualificationStatus) {
        if (!report[agg.qualificationStatus]) report[agg.qualificationStatus] = 0;
        report[agg.qualificationStatus] += agg._count._all;
      }
    });

    return report;
  }
  async getDailyActivityReport(
    user: { id: string; role: Role },
    filters: { startDate?: Date; endDate?: Date }
  ): Promise<{ date: string; total: number; byType: Record<string, number> }[]> {
    const baseWhere: Prisma.LeadActivityWhereInput = { deletedAt: null };
    if (user.role === Role.SALES_USER) {
      baseWhere.lead = { assignedToId: user.id };
    }
    
    if (!filters.startDate && !filters.endDate) {
      const d = new Date();
      d.setDate(d.getDate() - 30);
      d.setHours(0, 0, 0, 0);
      baseWhere.createdAt = { gte: d };
    } else {
      if (filters.startDate || filters.endDate) {
        baseWhere.createdAt = {
          ...(filters.startDate && { gte: filters.startDate }),
          ...(filters.endDate && { lte: filters.endDate }),
        };
      }
    }

    const activities = await prisma.leadActivity.findMany({
      where: baseWhere,
      select: { type: true, createdAt: true },
    });

    const grouped: Record<string, { date: string; total: number; byType: Record<string, number> }> = {};
    
    activities.forEach(act => {
      const dateStr = act.createdAt.toISOString().split('T')[0];
      if (!grouped[dateStr]) {
        grouped[dateStr] = { date: dateStr, total: 0, byType: {} };
      }
      grouped[dateStr].total += 1;
      if (!grouped[dateStr].byType[act.type]) {
        grouped[dateStr].byType[act.type] = 0;
      }
      grouped[dateStr].byType[act.type] += 1;
    });

    return Object.values(grouped).sort((a, b) => b.date.localeCompare(a.date));
  }

  async getExcelUploadReport(
    user: { id: string; role: Role },
    filters: { startDate?: Date; endDate?: Date }
  ): Promise<any[]> {
    if (user.role === Role.SALES_USER) return [];

    const baseWhere: Prisma.ExcelUploadBatchWhereInput = { deletedAt: null };
    if (filters.startDate || filters.endDate) {
      baseWhere.createdAt = {
        ...(filters.startDate && { gte: filters.startDate }),
        ...(filters.endDate && { lte: filters.endDate }),
      };
    }

    const batches = await prisma.excelUploadBatch.findMany({
      where: baseWhere,
      orderBy: { createdAt: 'desc' },
      include: {
        uploadedBy: {
          select: { firstName: true, lastName: true },
        },
      },
    });

    return batches.map(b => ({
      id: b.id,
      fileName: b.fileName,
      createdAt: b.createdAt,
      totalRecords: b.totalRecords,
      validRecords: b.validRecords,
      invalidRecords: b.invalidRecords,
      duplicateRecords: b.duplicateRecords,
      importedRecords: b.importedRecords,
      uploadedBy: b.uploadedBy,
    }));
  }

  async getDuplicateLeadReport(
    user: { id: string; role: Role },
    filters: { startDate?: Date; endDate?: Date }
  ): Promise<any[]> {
    const baseWhere: Prisma.LeadWhereInput = { deletedAt: null };
    if (user.role === Role.SALES_USER) {
      baseWhere.assignedToId = user.id;
    }

    const emailGroups = await prisma.lead.groupBy({
      by: ['email'],
      where: {
        ...baseWhere,
        email: { not: null },
      },
      having: {
        email: { _count: { gt: 1 } },
      },
    });

    const explicitDuplicates = await prisma.lead.findMany({
      where: {
        ...baseWhere,
        qualificationStatus: 'DUPLICATE',
        email: { not: null },
      },
      select: { email: true },
    });

    const duplicateEmails = new Set<string>();
    emailGroups.forEach(g => {
      if (g.email) duplicateEmails.add(g.email);
    });
    explicitDuplicates.forEach(d => {
      if (d.email) duplicateEmails.add(d.email);
    });

    const duplicateEmailsArray = Array.from(duplicateEmails);
    
    if (duplicateEmailsArray.length === 0) return [];

    const leads = await prisma.lead.findMany({
      where: {
        ...baseWhere,
        email: { in: duplicateEmailsArray },
      },
      include: {
        leadStage: { select: { name: true } }
      },
      orderBy: { createdAt: 'desc' },
    });

    const grouped: Record<string, any[]> = {};
    leads.forEach(lead => {
      const email = lead.email!;
      if (!grouped[email]) grouped[email] = [];
      grouped[email].push({
        id: lead.id,
        leadName: lead.leadName,
        mobileNumber: lead.mobileNumber,
        stage: lead.leadStage?.name || 'N/A',
        qualificationStatus: lead.qualificationStatus,
        createdAt: lead.createdAt,
      });
    });

    return Object.entries(grouped).map(([email, groupLeads]) => ({
      email,
      count: groupLeads.length,
      leads: groupLeads,
    }));
  }
}

export const reportsService = new ReportsService();
