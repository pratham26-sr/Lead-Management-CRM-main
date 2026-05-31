import { Role, ActivityType } from '@prisma/client';
import * as xlsx from 'xlsx';

import { ForbiddenError, NotFoundError, BadRequestError } from '../../core/errors/HttpErrors';
import { parsePagination, buildPaginationMeta } from '../../core/utils/paginate';
import { PaginatedResult } from '../../core/types/pagination';
import { logger } from '../../shared/logger';
import { prisma } from '../../shared/prisma.client';
import { leadsRepository, LeadDto } from './leads.repository';
import { leadActivitiesRepository } from '../lead-activities/lead-activities.repository';
import { enqueueLeadAssignment } from '../../jobs/queue';
import { notificationsService } from '../notifications/notifications.service';
import {
  CreateLeadInput,
  UpdateLeadInput,
  AssignLeadInput,
  UpdateLeadTagsInput,
  ListLeadsQuery,
} from './leads.schema';

export class LeadsService {
  /**
   * List leads. SALES_USER only sees their assigned leads.
   */
  async listLeads(
    query: ListLeadsQuery,
    actorId: string,
    actorRole: Role,
  ): Promise<PaginatedResult<LeadDto>> {
    const pagination = parsePagination(query);
    const scopedUserId = actorRole === Role.SALES_USER ? actorId : undefined;

    const { leads, total } = await leadsRepository.findAll(query, pagination, scopedUserId);
    const meta = buildPaginationMeta(total, pagination);
    return { data: leads, meta };
  }

  /**
   * Get a single lead. SALES_USER can only see assigned leads.
   */
  async getLeadById(id: string, actorId: string, actorRole: Role): Promise<LeadDto> {
    const lead = await leadsRepository.findById(id);
    if (!lead) throw new NotFoundError('Lead');

    if (actorRole === Role.SALES_USER && lead.assignedTo?.id !== actorId) {
      throw new ForbiddenError('You can only view your assigned leads');
    }

    return lead;
  }

  /**
   * Check if a mobile number is a duplicate.
   */
  async checkMobile(mobileNumber: string): Promise<{ exists: boolean; lead: { id: string; leadName: string } | null }> {
    const duplicate = await leadsRepository.findByMobile(mobileNumber);
    if (duplicate) {
      return { exists: true, lead: { id: duplicate.id, leadName: duplicate.leadName } };
    }
    return { exists: false, lead: null };
  }

  /**
   * Create a new lead.
   */
  async createLead(input: CreateLeadInput, actorId: string): Promise<{ lead: LeadDto; warning: string | null }> {
    // Campaign lookup-only by name
    if (input.campaignName) {
      const campaign = await prisma.campaign.findUnique({
        where: { name: input.campaignName },
      });
      if (!campaign) {
        throw new BadRequestError(`Campaign '${input.campaignName}' not found`);
      }
      input.campaignId = campaign.id;
    }

    // Active validation for Lead Source
    if (input.leadSourceId) {
      const source = await prisma.leadSource.findFirst({
        where: { id: input.leadSourceId, deletedAt: null },
      });
      if (!source) throw new NotFoundError('Lead source');
      if (!source.isActive) throw new BadRequestError('Selected lead source is inactive');
    }

    // Active validation for Lead Stage
    if (input.leadStageId) {
      const stage = await prisma.leadStage.findFirst({
        where: { id: input.leadStageId, deletedAt: null },
      });
      if (!stage) throw new NotFoundError('Lead stage');
      if (!stage.isActive) throw new BadRequestError('Selected lead stage is inactive');
    }

    // Duplicate mobile warning (non-blocking)
    let warning: string | null = null;
    if (input.mobileNumber) {
      const duplicate = await leadsRepository.findByMobile(input.mobileNumber);
      if (duplicate) {
        warning = 'Duplicate mobile number detected';
      }
    }

    const lead = await leadsRepository.create({ ...input, createdById: actorId });

    // Create system activity
    await leadActivitiesRepository.create({
      leadId: lead.id,
      createdById: actorId,
      type: ActivityType.SYSTEM,
      title: 'Lead created',
      description: `Lead "${lead.leadName}" was created`,
      metadata: { qualificationStatus: lead.qualificationStatus, aiCallStatus: lead.aiCallStatus },
      isInternal: false,
    });

    // Enqueue for assignment (ROUND_ROBIN default or MANUAL if specified)
    await enqueueLeadAssignment({
      leadId: lead.id,
      assignedToId: input.assignedToId, // If the input explicitly provides one, it will be MANUAL
      assignedById: actorId,
      leadTitle: lead.leadName,
      strategy: input.assignedToId ? 'MANUAL' : 'ROUND_ROBIN',
    });

    logger.info(`Lead created & queued for assignment`, { leadId: lead.id, actorId, leadName: lead.leadName });
    return { lead, warning };
  }

  /**
   * Update a lead. SALES_USER can only update their assigned leads.
   */
  async updateLead(
    id: string,
    input: UpdateLeadInput,
    actorId: string,
    actorRole: Role,
  ): Promise<{ lead: LeadDto; warning: string | null }> {
    const existing = await leadsRepository.findById(id);
    if (!existing) throw new NotFoundError('Lead');

    if (actorRole === Role.SALES_USER && existing.assignedTo?.id !== actorId) {
      throw new ForbiddenError('You can only update your assigned leads');
    }

    // Campaign lookup-only by name
    if (input.campaignName) {
      const campaign = await prisma.campaign.findUnique({
        where: { name: input.campaignName },
      });
      if (!campaign) {
        throw new BadRequestError(`Campaign '${input.campaignName}' not found`);
      }
      input.campaignId = campaign.id;
    }

    // Active-only enforcement applies on modification only, not on unmodified fields
    if (input.leadSourceId && input.leadSourceId !== existing.leadSource?.id) {
      const source = await prisma.leadSource.findFirst({
        where: { id: input.leadSourceId, deletedAt: null },
      });
      if (!source) throw new NotFoundError('Lead source');
      if (!source.isActive) throw new BadRequestError('Selected lead source is inactive');
    }

    if (input.leadStageId && input.leadStageId !== existing.leadStage?.id) {
      const stage = await prisma.leadStage.findFirst({
        where: { id: input.leadStageId, deletedAt: null },
      });
      if (!stage) throw new NotFoundError('Lead stage');
      if (!stage.isActive) throw new BadRequestError('Selected lead stage is inactive');
    }

    // Duplicate mobile warning (non-blocking)
    let warning: string | null = null;
    if (input.mobileNumber && input.mobileNumber !== existing.mobileNumber) {
      const duplicate = await leadsRepository.findByMobile(input.mobileNumber);
      if (duplicate) {
        warning = 'Duplicate mobile number detected';
      }
    }

    const updated = await leadsRepository.update(id, input);

    // Track lead stage changes in activity timeline
    if (input.leadStageId && input.leadStageId !== existing.leadStage?.id) {
      await leadActivitiesRepository.create({
        leadId: id,
        createdById: actorId,
        type: ActivityType.STATUS_CHANGE,
        title: `Lead stage changed`,
        metadata: { oldStageId: existing.leadStage?.id, newStageId: input.leadStageId },
        isInternal: false,
      });
    }

    // Track assignment changes in activity timeline
    if (input.assignedToId !== undefined && input.assignedToId !== existing.assignedTo?.id) {
      await leadActivitiesRepository.create({
        leadId: id,
        createdById: actorId,
        type: ActivityType.ASSIGNMENT_CHANGE,
        title: input.assignedToId ? 'Lead assigned' : 'Lead unassigned',
        metadata: {
          previousAssignedToId: existing.assignedTo?.id ?? null,
          newAssignedToId: input.assignedToId,
        },
        isInternal: false,
      });

      if (input.assignedToId) {
        await notificationsService.createNotification({
          userId: input.assignedToId,
          title: updated.leadName,
          message: 'You have been assigned a new lead.',
          type: 'LEAD_ASSIGNED',
          linkId: id,
          linkType: 'LEAD',
        });
      }
    }

    logger.info(`Lead updated`, { leadId: id, actorId });
    return { lead: updated, warning };
  }

  /**
   * Assign a lead to a user (ADMIN+).
   */
  async assignLead(id: string, input: AssignLeadInput, actorId: string): Promise<LeadDto> {
    const existing = await leadsRepository.findById(id);
    if (!existing) throw new NotFoundError('Lead');

    // Validate assignee exists if provided
    if (input.assignedToId) {
      const assignee = await prisma.user.findFirst({
        where: { id: input.assignedToId, deletedAt: null, isActive: true },
      });
      if (!assignee) throw new NotFoundError('Assignee user');
    }

    // Queue the assignment instead of updating synchronously
    await enqueueLeadAssignment({
      leadId: id,
      assignedToId: input.assignedToId || undefined,
      assignedById: actorId,
      leadTitle: existing.leadName,
      strategy: 'MANUAL',
    });

    logger.info(`Lead manual assignment queued`, { leadId: id, assignedToId: input.assignedToId, actorId });
    return existing; // Returns current state since assignment is now async
  }

  /**
   * Update lead tags.
   */
  async updateLeadTags(id: string, input: UpdateLeadTagsInput, _actorRole: Role): Promise<LeadDto> {
    const existing = await leadsRepository.findById(id);
    if (!existing) throw new NotFoundError('Lead');

    return leadsRepository.updateTags(id, input.tags);
  }

  /**
   * Soft delete a lead (ADMIN+).
   */
  async deleteLead(id: string, actorId: string, actorRole: Role): Promise<void> {
    const existing = await leadsRepository.findById(id);
    if (!existing) throw new NotFoundError('Lead');

    if (actorRole === Role.SALES_USER) {
      throw new ForbiddenError('Insufficient permissions to delete leads');
    }

    await leadsRepository.softDelete(id);
    logger.info(`Lead soft-deleted`, { leadId: id, actorId });
  }

  /**
   * Get pipeline analytics.
   */
  async getPipelineStats(): Promise<{
    totalBudget: number;
    stageDistribution: Array<{
      stageId: string;
      stageName: string;
      count: number;
      totalBudget: number;
    }>;
  }> {
    return leadsRepository.getPipelineStats();
  }

  /**
   * Generates the Excel template buffer for Lead Bulk Upload.
   */
  async getTemplateBuffer(): Promise<Buffer> {
    const headers = [
      'Lead Name',
      'Company Name',
      'Mobile Number',
      'Alternate Mobile Number',
      'Email',
      'City',
      'State',
      'Country',
      'Business Type',
      'Requirement Type',
      'Lead Source',
      'Campaign Name',
      'Budget',
      'Timeline',
      'Current Process',
      'Remarks',
    ];

    // Create a worksheet and workbook
    const ws = xlsx.utils.aoa_to_sheet([headers]);
    const wb = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(wb, ws, 'Template');

    // Write file to a buffer
    const buf = xlsx.write(wb, { type: 'buffer', bookType: 'xlsx' });
    return buf;
  }

  /**
   * Parses Excel file rows and returns a validated preview list.
   */
  async parseAndValidateExcel(buffer: Buffer): Promise<{
    totalRows: number;
    validRows: number;
    duplicateRows: number;
    invalidRows: number;
    rows: any[];
  }> {
    const workbook = xlsx.read(buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    
    // Parse sheet to JSON array
    const rawRows = xlsx.utils.sheet_to_json(sheet) as any[];

    // Pre-load active lead sources and campaigns for fast matching
    const [activeSources, activeCampaigns] = await Promise.all([
      prisma.leadSource.findMany({ where: { deletedAt: null, isActive: true }, select: { id: true, name: true } }),
      prisma.campaign.findMany({ where: { deletedAt: null }, select: { id: true, name: true } }),
    ]);

    const sourceNameMap = new Map(activeSources.map(s => [s.name.toLowerCase().trim(), s.id]));
    const campaignNameMap = new Map(activeCampaigns.map(c => [c.name.toLowerCase().trim(), c.id]));

    // Batch-load all mobile numbers and emails from raw rows to avoid N+1 queries
    const rawMobiles = rawRows
      .map(r => {
        const key = Object.keys(r).find(k => k.trim().toLowerCase() === 'mobile number');
        return key ? String(r[key]).trim() : null;
      })
      .filter((m): m is string => !!m);

    const rawEmails = rawRows
      .map(r => {
        const key = Object.keys(r).find(k => k.trim().toLowerCase() === 'email');
        return key ? String(r[key]).trim() : null;
      })
      .filter((e): e is string => !!e && e !== '');

    const [existingMobileLeads, existingEmailLeads] = await Promise.all([
      prisma.lead.findMany({
        where: { mobileNumber: { in: rawMobiles }, deletedAt: null },
        select: { mobileNumber: true },
      }),
      rawEmails.length > 0
        ? prisma.lead.findMany({
            where: { email: { in: rawEmails }, deletedAt: null },
            select: { email: true },
          })
        : Promise.resolve([]),
    ]);

    const existingMobileSet = new Set(existingMobileLeads.map(l => l.mobileNumber));
    const existingEmailSet = new Set(existingEmailLeads.map(l => l.email).filter((e): e is string => !!e));

    const resultRows: any[] = [];
    const seenMobileInFile = new Set<string>();

    let validRows = 0;
    let duplicateRows = 0;
    let invalidRows = 0;

    for (let i = 0; i < rawRows.length; i++) {
      const raw = rawRows[i];
      const rowNumber = i + 2; // header is row 1, 0-indexed index i is row 2
      const errors: string[] = [];
      let status: 'valid' | 'duplicate' | 'invalid' = 'valid';

      // Map raw columns dynamically (case-insensitive headers)
      const data: any = {};
      Object.keys(raw).forEach(key => {
        const normKey = key.trim().toLowerCase();
        const value = raw[key];
        if (normKey === 'lead name') data.leadName = String(value).trim();
        else if (normKey === 'company name') data.companyName = String(value).trim();
        else if (normKey === 'mobile number') data.mobileNumber = String(value).trim();
        else if (normKey === 'alternate mobile number') data.alternateMobileNumber = String(value).trim();
        else if (normKey === 'email') data.email = String(value).trim();
        else if (normKey === 'city') data.city = String(value).trim();
        else if (normKey === 'state') data.state = String(value).trim();
        else if (normKey === 'country') data.country = String(value).trim();
        else if (normKey === 'business type') data.businessType = String(value).trim();
        else if (normKey === 'requirement type') data.requirementType = String(value).trim();
        else if (normKey === 'lead source') data.leadSource = String(value).trim();
        else if (normKey === 'campaign name') data.campaignName = String(value).trim();
        else if (normKey === 'budget') data.budget = (value !== undefined && value !== null && value !== '') ? Number(value) : null;
        else if (normKey === 'timeline') data.timeline = String(value).trim();
        else if (normKey === 'current process') data.currentProcess = String(value).trim();
        else if (normKey === 'remarks') data.remarks = String(value).trim();
      });

      // 1. Validate Lead Name
      if (!data.leadName) {
        errors.push('Lead Name is required');
        status = 'invalid';
      }

      // 2. Validate Mobile Number
      if (!data.mobileNumber) {
        errors.push('Mobile Number is required');
        status = 'invalid';
      } else {
        const mob = String(data.mobileNumber);
        // Simple format check (minimum 5 digits for general support, or customized length)
        if (!/^\+?[0-9\-\s]{5,20}$/.test(mob)) {
          errors.push('Mobile Number format is invalid');
          status = 'invalid';
        } else if (seenMobileInFile.has(mob)) {
          errors.push('Duplicate Mobile Number in Excel file');
          status = 'duplicate';
        } else {
          seenMobileInFile.add(mob);
          // Check DB duplicate using pre-loaded batch set (avoids N+1)
          if (existingMobileSet.has(mob)) {
            errors.push('Mobile Number already exists in CRM');
            status = 'duplicate';
          }
        }
      }

      // 3. Validate Email
      if (data.email) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) {
          errors.push('Email format is invalid');
          status = 'invalid';
        } else if (existingEmailSet.has(data.email)) {
          errors.push('Email already exists in CRM');
          status = 'duplicate';
        }
      }

      // 4. Match Lead Source (lookup-only on active sources)
      if (data.leadSource) {
        const matchedSourceId = sourceNameMap.get(data.leadSource.toLowerCase());
        if (matchedSourceId) {
          data.leadSourceId = matchedSourceId;
        } else {
          errors.push(`Lead Source '${data.leadSource}' is inactive or does not exist`);
          status = 'invalid';
        }
      }

      // 5. Match Campaign (lookup-only, fail if mismatch)
      if (data.campaignName) {
        const matchedCampaignId = campaignNameMap.get(data.campaignName.toLowerCase());
        if (matchedCampaignId) {
          data.campaignId = matchedCampaignId;
        } else {
          errors.push(`Campaign '${data.campaignName}' does not exist`);
          status = 'invalid';
        }
      }

      // 6. Validate Budget
      if (data.budget !== undefined && isNaN(data.budget)) {
        errors.push('Budget must be a valid number');
        status = 'invalid';
      }

      // Update aggregation counters
      if (status === 'invalid') invalidRows++;
      else if (status === 'duplicate') duplicateRows++;
      else validRows++;

      resultRows.push({
        rowNumber,
        status,
        data,
        errors,
      });
    }

    return {
      totalRows: rawRows.length,
      validRows,
      duplicateRows,
      invalidRows,
      rows: resultRows,
    };
  }

  /**
   * Imports valid rows from Excel file buffer.
   */
  async confirmUpload(buffer: Buffer, actorId: string): Promise<{ imported: number; skipped: number; failed: number }> {
    const preview = await this.parseAndValidateExcel(buffer);

    // Fetch default lead stage (first active stage sorted by sequence)
    const defaultStage = await prisma.leadStage.findFirst({
      where: { deletedAt: null, isActive: true },
      orderBy: { sequence: 'asc' },
      select: { id: true },
    });

    const defaultStageId = defaultStage?.id ?? null;

    // Filter only valid records
    const validRows = preview.rows.filter(r => r.status === 'valid');

    // Build lead create data helper
    const buildLeadData = (data: any) => ({
      leadName: data.leadName,
      companyName: data.companyName ?? null,
      mobileNumber: String(data.mobileNumber),
      alternateMobileNumber: data.alternateMobileNumber ?? null,
      email: data.email ?? null,
      city: data.city ?? null,
      state: data.state ?? null,
      country: data.country ?? null,
      businessType: data.businessType ?? null,
      requirementType: data.requirementType ?? null,
      currentProcess: data.currentProcess ?? null,
      budget: (data.budget !== undefined && data.budget !== null && data.budget !== '') ? Number(data.budget) : null,
      timeline: data.timeline ?? null,
      remarks: data.remarks ?? null,
      description: data.remarks ?? null,
      createdById: actorId,
      leadSourceId: data.leadSourceId ?? null,
      leadStageId: defaultStageId,
      campaignId: data.campaignId ?? null,
      priority: 'MEDIUM',
    });

    // Wrap all inserts in a single transaction
    let createdLeads: Array<{ id: string; leadName: string }> = [];
    try {
      createdLeads = await prisma.$transaction(
        validRows.map(row => prisma.lead.create({
          data: buildLeadData(row.data),
          select: { id: true, leadName: true },
        }))
      );
    } catch (error) {
      logger.error('[Import] Transaction failed during bulk lead create', { error });
    }

    // Log system activity for each created lead (outside transaction to avoid bloating it)
    for (const lead of createdLeads) {
      try {
        await leadActivitiesRepository.create({
          leadId: lead.id,
          createdById: actorId,
          type: ActivityType.SYSTEM,
          title: 'Lead created',
          description: `Lead "${lead.leadName}" was created via Excel Import`,
          isInternal: false,
        });
      } catch (err) {
        logger.error('[Import] Failed to write activity for lead', { leadId: lead.id, err });
      }
    }

    // Write upload batch audit record
    await prisma.excelUploadBatch.create({
      data: {
        uploadedById: actorId,
        fileName: 'excel_import',
        totalRecords: preview.totalRows,
        validRecords: preview.validRows,
        duplicateRecords: preview.duplicateRows,
        invalidRecords: preview.invalidRows,
        importedRecords: createdLeads.length,
      },
    }).catch(err => console.error('[Import] Failed to write upload batch record', err));

    // Enqueue round-robin assignment for each created lead
    for (const lead of createdLeads) {
      enqueueLeadAssignment({
        leadId: lead.id,
        assignedById: actorId,
        leadTitle: lead.leadName,
        strategy: 'ROUND_ROBIN',
      }).catch(err => console.error('[Import] Assignment failed for lead', lead.id, err));
    }

    return {
      imported: createdLeads.length,
      skipped: preview.duplicateRows,
      failed: preview.invalidRows + (validRows.length - createdLeads.length),
    };
  }

  /**
   * Mark a lead as Converted.
   */
  async markLeadConverted(leadId: string, userId: string): Promise<LeadDto> {
    const existing = await leadsRepository.findById(leadId);
    if (!existing) throw new NotFoundError('Lead');

    const convertedStage = await prisma.leadStage.findFirst({ where: { name: 'Converted' } });

    const lead = await leadsRepository.update(leadId, {
      leadStageId: convertedStage?.id ?? undefined,
      qualificationStatus: 'QUALIFIED' as any,
    });

    await leadActivitiesRepository.create({
      leadId,
      createdById: userId,
      type: ActivityType.STATUS_CHANGE,
      title: 'Lead marked as Converted',
      description: 'Lead marked as Converted',
      isInternal: false,
    });

    return lead;
  }

  /**
   * Mark a lead as Lost with a reason.
   */
  async markLeadLost(leadId: string, reason: string, userId: string): Promise<LeadDto> {
    const existing = await leadsRepository.findById(leadId);
    if (!existing) throw new NotFoundError('Lead');

    const lostStage = await prisma.leadStage.findFirst({ where: { name: 'Lost' } });

    const lead = await leadsRepository.update(leadId, {
      leadStageId: lostStage?.id ?? undefined,
      lostReason: reason,
    });

    await leadActivitiesRepository.create({
      leadId,
      createdById: userId,
      type: ActivityType.STATUS_CHANGE,
      title: 'Lead marked as Lost',
      description: 'Lead marked as Lost. Reason: ' + reason,
      isInternal: false,
    });

    return lead;
  }
}

export const leadsService = new LeadsService();
