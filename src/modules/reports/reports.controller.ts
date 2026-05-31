import { Request, Response } from 'express';
import { asyncHandler } from '../../core/utils/asyncHandler';
import { sendSuccess } from '../../core/utils/response';
import { reportsService } from './reports.service';

// ─── CSV helper ───────────────────────────────────────────────────────────────

const toCSV = (rows: any[]): string => {
  if (!rows.length) return '';
  const h = Object.keys(rows[0]).join(',');
  const b = rows.map(r =>
    Object.values(r)
      .map(v => JSON.stringify(v ?? ''))
      .join(',')
  );
  return [h, ...b].join('\n');
};

const sendCSV = (res: Response, data: any[], filename = 'report.csv'): void => {
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(toCSV(data));
};

// ─── Controller ───────────────────────────────────────────────────────────────

class ReportsController {
  /**
   * Validates a date query param.
   * Returns undefined if the param is absent.
   * Sends a 400 and returns null if the param is present but invalid.
   */
  private validateDate(
    res: Response,
    s: any,
    field: string
  ): Date | undefined | null {
    if (!s) return undefined;
    const d = new Date(String(s));
    if (isNaN(d.getTime())) {
      res.status(400).json({ message: `Invalid ${field}` });
      return null;
    }
    return d;
  }

  /**
   * Parse and validate common filter params from query string.
   * Returns null if any date is invalid (response already sent).
   */
  private parseFilters(
    req: Request,
    res: Response
  ): {
    startDate?: Date;
    endDate?: Date;
    userId?: string;
    assignedUserId?: string;
    campaignId?: string;
    sourceId?: string;
    leadSourceId?: string;
  } | null {
    const startDate = this.validateDate(res, req.query.startDate, 'startDate');
    if (startDate === null) return null;

    const endDate = this.validateDate(res, req.query.endDate, 'endDate');
    if (endDate === null) return null;

    return {
      startDate,
      endDate,
      userId: req.query.userId as string | undefined,
      assignedUserId: req.query.assignedUserId as string | undefined,
      campaignId: req.query.campaignId as string | undefined,
      sourceId: req.query.sourceId as string | undefined,
      leadSourceId: req.query.leadSourceId as string | undefined,
    };
  }

  /**
   * GET /reports/dashboard-kpis
   * Returns optimized dashboard KPIs tailored to the user's role.
   */
  getDashboardKPIs = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const filters = this.parseFilters(req, res);
    if (filters === null) return;

    const user = { id: req.user!.id, role: req.user!.role };
    const kpis = await reportsService.getDashboardKPIs(user, {
      startDate: filters.startDate,
      endDate: filters.endDate,
      leadSourceId: filters.leadSourceId ?? filters.sourceId,
      assignedUserId: filters.assignedUserId,
      campaignId: filters.campaignId,
    });
    sendSuccess(res, kpis, 'Dashboard KPIs retrieved successfully');
  });

  getCampaignReport = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const filters = this.parseFilters(req, res);
    if (filters === null) return;

    const user = { id: req.user!.id, role: req.user!.role };
    const data = await reportsService.getCampaignReport(user, filters);

    if (req.query.format === 'csv') {
      sendCSV(res, data, 'campaign-report.csv');
      return;
    }
    sendSuccess(res, data, 'Campaign report retrieved');
  });

  getSourceReport = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const filters = this.parseFilters(req, res);
    if (filters === null) return;

    const user = { id: req.user!.id, role: req.user!.role };
    const data = await reportsService.getSourceReport(user, filters);

    if (req.query.format === 'csv') {
      sendCSV(res, data, 'source-report.csv');
      return;
    }
    sendSuccess(res, data, 'Source report retrieved');
  });

  getStageReport = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const filters = this.parseFilters(req, res);
    if (filters === null) return;

    const user = { id: req.user!.id, role: req.user!.role };
    const data = await reportsService.getStageReport(user, filters);

    if (req.query.format === 'csv') {
      sendCSV(res, data, 'stage-report.csv');
      return;
    }
    sendSuccess(res, data, 'Stage report retrieved');
  });

  getFollowUpReport = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const filters = this.parseFilters(req, res);
    if (filters === null) return;

    const user = { id: req.user!.id, role: req.user!.role };
    const data = await reportsService.getFollowUpReport(user, filters);

    if (req.query.format === 'csv') {
      // Follow-up report returns a Record<string,number> — convert to row array for CSV
      const rows = Object.entries(data).map(([status, count]) => ({ status, count }));
      sendCSV(res, rows, 'followup-report.csv');
      return;
    }
    sendSuccess(res, data, 'Follow-up report retrieved');
  });

  getUserPerformanceReport = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const filters = this.parseFilters(req, res);
    if (filters === null) return;

    const user = { id: req.user!.id, role: req.user!.role };
    const data = await reportsService.getUserPerformanceReport(user, filters);

    if (req.query.format === 'csv') {
      sendCSV(res, data, 'user-performance-report.csv');
      return;
    }
    sendSuccess(res, data, 'User performance report retrieved');
  });

  getConversionReport = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const filters = this.parseFilters(req, res);
    if (filters === null) return;

    const user = { id: req.user!.id, role: req.user!.role };
    const data = await reportsService.getConversionReport(user, filters);
    sendSuccess(res, data, 'Conversion report retrieved');
  });

  getDailyActivityReport = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const filters = this.parseFilters(req, res);
    if (filters === null) return;

    const user = { id: req.user!.id, role: req.user!.role };
    const data = await reportsService.getDailyActivityReport(user, filters);

    if (req.query.format === 'csv') {
      // Flatten byType for CSV
      const rows = data.map(d => ({
        date: d.date,
        total: d.total,
        ...d.byType
      }));
      sendCSV(res, rows, 'daily-activity-report.csv');
      return;
    }
    sendSuccess(res, data, 'Daily activity report retrieved');
  });

  getExcelUploadReport = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const filters = this.parseFilters(req, res);
    if (filters === null) return;

    const user = { id: req.user!.id, role: req.user!.role };
    const data = await reportsService.getExcelUploadReport(user, filters);

    if (req.query.format === 'csv') {
      const rows = data.map(d => ({
        ...d,
        uploadedBy: `${d.uploadedBy.firstName} ${d.uploadedBy.lastName}`
      }));
      sendCSV(res, rows, 'excel-upload-report.csv');
      return;
    }
    sendSuccess(res, data, 'Excel upload report retrieved');
  });

  getDuplicateLeadReport = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const filters = this.parseFilters(req, res);
    if (filters === null) return;

    const user = { id: req.user!.id, role: req.user!.role };
    const data = await reportsService.getDuplicateLeadReport(user, filters);

    if (req.query.format === 'csv') {
      const rows: any[] = [];
      data.forEach(group => {
        group.leads.forEach((lead: any) => {
          rows.push({
            email: group.email,
            leadId: lead.id,
            leadName: lead.leadName,
            mobileNumber: lead.mobileNumber,
            stage: lead.stage,
            qualificationStatus: lead.qualificationStatus,
            createdAt: lead.createdAt
          });
        });
      });
      sendCSV(res, rows, 'duplicate-lead-report.csv');
      return;
    }
    sendSuccess(res, data, 'Duplicate lead report retrieved');
  });
}

export const reportsController = new ReportsController();
