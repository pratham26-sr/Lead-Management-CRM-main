import { Request, Response } from 'express';

import { asyncHandler } from '../../core/utils/asyncHandler';
import { sendSuccess, sendPaginated } from '../../core/utils/response';
import { notificationsService } from './notifications.service';

export class NotificationsController {
  list = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const result = await notificationsService.listNotifications(req.user!.id, req.query as never);
    sendPaginated(res, result.data, result.meta, 'Notifications retrieved');
  });

  getUnreadCount = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const result = await notificationsService.getUnreadCount(req.user!.id);
    sendSuccess(res, result, 'Unread notification count retrieved');
  });

  markAsRead = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const notification = await notificationsService.markAsRead(req.params.id, req.user!.id);
    sendSuccess(res, notification, 'Notification marked as read');
  });

  markAllAsRead = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const result = await notificationsService.markAllAsRead(req.user!.id);
    sendSuccess(res, result, 'All notifications marked as read');
  });
}

export const notificationsController = new NotificationsController();
