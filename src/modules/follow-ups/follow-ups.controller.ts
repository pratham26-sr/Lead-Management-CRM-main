import { Request, Response } from 'express';

import { asyncHandler } from '../../core/utils/asyncHandler';
import { sendSuccess, sendCreated, sendPaginated, sendNoContent } from '../../core/utils/response';
import { followUpsService } from './follow-ups.service';

export class FollowUpsController {
  list = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const result = await followUpsService.listFollowUps(req.query as never, req.user!.id, req.user!.role);
    sendPaginated(res, result.data, result.meta, 'Follow-ups retrieved');
  });

  getById = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const followUp = await followUpsService.getFollowUpById(req.params.id, req.user!.id, req.user!.role);
    sendSuccess(res, followUp, 'Follow-up retrieved');
  });

  create = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const followUp = await followUpsService.createFollowUp(req.body, req.user!.id, req.user!.role);
    sendCreated(res, followUp, 'Follow-up scheduled successfully');
  });

  update = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const followUp = await followUpsService.updateFollowUp(req.params.id, req.body, req.user!.id, req.user!.role);
    sendSuccess(res, followUp, 'Follow-up updated successfully');
  });

  delete = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    await followUpsService.deleteFollowUp(req.params.id, req.user!.id, req.user!.role);
    sendNoContent(res);
  });
}

export const followUpsController = new FollowUpsController();
