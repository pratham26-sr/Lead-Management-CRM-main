import { Request, Response } from 'express';

import { asyncHandler } from '../../core/utils/asyncHandler';
import { sendSuccess, sendCreated, sendPaginated, sendNoContent } from '../../core/utils/response';
import { leadSourcesService } from './lead-sources.service';

export class LeadSourcesController {
  /**
   * GET /lead-sources
   */
  list = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const result = await leadSourcesService.listSources(req.query as never);
    sendPaginated(res, result.data, result.meta, 'Lead sources retrieved');
  });

  /**
   * GET /lead-sources/:id
   */
  getById = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const source = await leadSourcesService.getSourceById(req.params.id);
    sendSuccess(res, source, 'Lead source retrieved');
  });

  /**
   * POST /lead-sources
   */
  create = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const source = await leadSourcesService.createSource(req.body);
    sendCreated(res, source, 'Lead source created successfully');
  });

  /**
   * PATCH /lead-sources/:id
   */
  update = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const source = await leadSourcesService.updateSource(req.params.id, req.body);
    sendSuccess(res, source, 'Lead source updated successfully');
  });

  /**
   * PATCH /lead-sources/:id/activate
   */
  toggleActive = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const source = await leadSourcesService.toggleActive(req.params.id, req.body.isActive);
    sendSuccess(res, source, `Lead source ${req.body.isActive ? 'activated' : 'deactivated'} successfully`);
  });

  /**
   * DELETE /lead-sources/:id
   */
  delete = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    await leadSourcesService.deleteSource(req.params.id);
    sendNoContent(res);
  });
}

export const leadSourcesController = new LeadSourcesController();
