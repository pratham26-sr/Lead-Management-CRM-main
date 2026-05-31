import { Router } from 'express';

import { authenticate } from '../../core/middleware/authenticate.middleware';
import { validate } from '../../core/middleware/validate.middleware';
import { notificationsController } from './notifications.controller';
import { listNotificationsQuerySchema } from './notifications.schema';

const router = Router();

// All routes require authentication
router.use(authenticate);

/**
 * @route  GET /api/v1/notifications
 */
router.get('/', validate(listNotificationsQuerySchema, 'query'), notificationsController.list);

/**
 * @route  GET /api/v1/notifications/unread-count
 */
router.get('/unread-count', notificationsController.getUnreadCount);

/**
 * @route  PATCH /api/v1/notifications/read-all
 */
router.patch('/read-all', notificationsController.markAllAsRead);

/**
 * @route  PATCH /api/v1/notifications/:id/read
 */
router.patch('/:id/read', notificationsController.markAsRead);

export { router as notificationsRouter };
