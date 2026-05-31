import { Router } from 'express';
import { AuditAction } from '@prisma/client';

import { authenticate } from '../../core/middleware/authenticate.middleware';
import { validate } from '../../core/middleware/validate.middleware';
import { auditLog } from '../../core/middleware/auditLogger.middleware';
import { followUpsController } from './follow-ups.controller';
import {
  createFollowUpSchema,
  updateFollowUpSchema,
  listFollowUpsQuerySchema,
} from './follow-ups.schema';

const router = Router();

// All routes require authentication
router.use(authenticate);

/**
 * @route  GET /api/v1/follow-ups
 */
router.get('/', validate(listFollowUpsQuerySchema, 'query'), followUpsController.list);

/**
 * @route  GET /api/v1/follow-ups/:id
 */
router.get('/:id', followUpsController.getById);

/**
 * @route  POST /api/v1/follow-ups
 */
router.post(
  '/',
  validate(createFollowUpSchema),
  auditLog({ action: AuditAction.CREATE, resource: 'follow_ups' }),
  followUpsController.create,
);

/**
 * @route  PATCH /api/v1/follow-ups/:id
 */
router.patch(
  '/:id',
  validate(updateFollowUpSchema),
  auditLog({ action: AuditAction.UPDATE, resource: 'follow_ups' }),
  followUpsController.update,
);

/**
 * @route  DELETE /api/v1/follow-ups/:id
 */
router.delete(
  '/:id',
  auditLog({ action: AuditAction.DELETE, resource: 'follow_ups' }),
  followUpsController.delete,
);

export { router as followUpsRouter };
