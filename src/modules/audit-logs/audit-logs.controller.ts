import { Request, Response } from 'express';

import { asyncHandler } from '../../core/utils/asyncHandler';
import { sendPaginated } from '../../core/utils/response';
import { auditLogsService } from './audit-logs.service';

export class AuditLogsController {
  /**
   * GET /audit-logs
   */
  list = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const query = {
      page: Number(req.query.page) || 1,
      limit: Number(req.query.limit) || 20,
      userId: req.query.userId as string | undefined,
      action: req.query.action as string | undefined,
      resource: req.query.resource as string | undefined,
      resourceId: req.query.resourceId as string | undefined,
      startDate: req.query.startDate as string | undefined,
      endDate: req.query.endDate as string | undefined,
      sortOrder: (req.query.sortOrder as 'asc' | 'desc') ?? 'desc',
    };

    const result = await auditLogsService.listLogs(query as never);
    sendPaginated(res, result.data, result.meta, 'Audit logs retrieved');
  });
}

export const auditLogsController = new AuditLogsController();
