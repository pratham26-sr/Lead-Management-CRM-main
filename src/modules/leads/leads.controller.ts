import { Request, Response } from 'express';

import { asyncHandler } from '../../core/utils/asyncHandler';
import { sendSuccess, sendCreated, sendPaginated, sendNoContent } from '../../core/utils/response';
import { leadsService } from './leads.service';
import { leadActivitiesService } from '../lead-activities/lead-activities.service';
import { BadRequestError } from '../../core/errors/HttpErrors';

export class LeadsController {
  /**
   * GET /leads
   */
  list = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const result = await leadsService.listLeads(req.query as never, req.user!.id, req.user!.role);
    sendPaginated(res, result.data, result.meta, 'Leads retrieved');
  });

  /**
   * GET /leads/stats
   */
  getStats = asyncHandler(async (_req: Request, res: Response): Promise<void> => {
    const stats = await leadsService.getPipelineStats();
    sendSuccess(res, stats, 'Pipeline statistics retrieved');
  });

  /**
   * GET /leads/check-mobile
   */
  checkMobile = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const mobile = req.query.mobileNumber as string;
    if (!mobile) {
      throw new BadRequestError('Mobile number is required');
    }
    const check = await leadsService.checkMobile(mobile);
    sendSuccess(res, check, 'Mobile check completed');
  });

  /**
   * GET /leads/:id
   */
  getById = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const lead = await leadsService.getLeadById(req.params.id, req.user!.id, req.user!.role);
    sendSuccess(res, lead, 'Lead retrieved');
  });

  /**
   * POST /leads
   */
  create = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const result = await leadsService.createLead(req.body, req.user!.id);
    // Send success with warning if present
    res.status(201).json({
      success: true,
      message: 'Lead created successfully',
      data: result.lead,
      warning: result.warning,
    });
  });

  /**
   * PATCH /leads/:id
   */
  update = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const result = await leadsService.updateLead(
      req.params.id,
      req.body,
      req.user!.id,
      req.user!.role,
    );
    res.status(200).json({
      success: true,
      message: 'Lead updated successfully',
      data: result.lead,
      warning: result.warning,
    });
  });

  /**
   * PATCH /leads/:id/assign
   */
  assign = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const lead = await leadsService.assignLead(req.params.id, req.body, req.user!.id);
    sendSuccess(res, lead, 'Lead assigned successfully');
  });

  /**
   * PUT /leads/:id/tags
   */
  updateTags = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const lead = await leadsService.updateLeadTags(req.params.id, req.body, req.user!.role);
    sendSuccess(res, lead, 'Lead tags updated');
  });

  /**
   * DELETE /leads/:id
   */
  delete = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    await leadsService.deleteLead(req.params.id, req.user!.id, req.user!.role);
    sendNoContent(res);
  });

  /**
   * GET /leads/:id/activities
   */
  getActivities = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const result = await leadActivitiesService.getTimeline(
      req.params.id,
      req.query as never,
      req.user!.id,
      req.user!.role,
    );
    sendPaginated(res, result.data, result.meta, 'Lead activities retrieved');
  });

  /**
   * POST /leads/:id/activities
   */
  addActivity = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const activity = await leadActivitiesService.addActivity(
      req.params.id,
      req.body,
      req.user!.id,
      req.user!.role,
    );
    sendCreated(res, activity, 'Activity added successfully');
  });

  /**
   * PATCH /leads/:id/convert
   */
  convert = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const lead = await leadsService.markLeadConverted(req.params.id, req.user!.id);
    sendSuccess(res, lead, 'Lead marked as converted');
  });

  /**
   * PATCH /leads/:id/lost
   */
  lost = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { reason } = req.body;
    if (!reason || typeof reason !== 'string' || !reason.trim()) {
      throw new BadRequestError('reason is required to mark a lead as lost');
    }
    const lead = await leadsService.markLeadLost(req.params.id, reason.trim(), req.user!.id);
    sendSuccess(res, lead, 'Lead marked as lost');
  });

  /**
   * GET /leads/upload/template
   */
  downloadTemplate = asyncHandler(async (_req: Request, res: Response): Promise<void> => {
    const buffer = await leadsService.getTemplateBuffer();
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename=leads_template.xlsx');
    res.send(buffer);
  });

  /**
   * POST /leads/upload/preview
   */
  previewUpload = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.file) {
      throw new BadRequestError('Excel file is required');
    }
    const result = await leadsService.parseAndValidateExcel(req.file.buffer);
    sendSuccess(res, result, 'Excel validation preview generated');
  });

  /**
   * POST /leads/upload/confirm
   */
  confirmUpload = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    if (!req.file) {
      throw new BadRequestError('Excel file is required');
    }
    const result = await leadsService.confirmUpload(req.file.buffer, req.user!.id);
    sendSuccess(res, result, 'Excel import completed');
  });
}

export const leadsController = new LeadsController();
