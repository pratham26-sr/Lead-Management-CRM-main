import { Request, Response } from 'express';

import { asyncHandler } from '../../core/utils/asyncHandler';
import { sendSuccess, sendCreated, sendPaginated, sendNoContent } from '../../core/utils/response';
import { leadStagesService } from './lead-stages.service';

export class LeadStagesController {
  /**
   * GET /lead-stages
   */
  list = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const result = await leadStagesService.listStages(req.query as never);
    sendPaginated(res, result.data, result.meta, 'Lead stages retrieved');
  });

  /**
   * GET /lead-stages/:id
   */
  getById = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const stage = await leadStagesService.getStageById(req.params.id);
    sendSuccess(res, stage, 'Lead stage retrieved');
  });

  /**
   * POST /lead-stages
   */
  create = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const stage = await leadStagesService.createStage(req.body);
    sendCreated(res, stage, 'Lead stage created successfully');
  });

  /**
   * PATCH /lead-stages/:id
   */
  update = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const stage = await leadStagesService.updateStage(req.params.id, req.body);
    sendSuccess(res, stage, 'Lead stage updated successfully');
  });

  /**
   * PATCH /lead-stages/:id/activate
   */
  toggleActive = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const stage = await leadStagesService.toggleActive(req.params.id, req.body.isActive);
    sendSuccess(res, stage, `Lead stage ${req.body.isActive ? 'activated' : 'deactivated'} successfully`);
  });

  /**
   * PATCH /lead-stages/reorder
   */
  reorder = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    await leadStagesService.reorderStages(req.body);
    sendSuccess(res, null, 'Lead stages reordered successfully');
  });

  /**
   * DELETE /lead-stages/:id
   */
  delete = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    await leadStagesService.deleteStage(req.params.id);
    sendNoContent(res);
  });
}

export const leadStagesController = new LeadStagesController();
