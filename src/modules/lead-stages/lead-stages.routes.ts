import { Router } from 'express';
import { Role, AuditAction } from '@prisma/client';

import { authenticate } from '../../core/middleware/authenticate.middleware';
import { authorize } from '../../core/middleware/authorize.middleware';
import { validate } from '../../core/middleware/validate.middleware';
import { auditLog } from '../../core/middleware/auditLogger.middleware';
import { leadStagesController } from './lead-stages.controller';
import {
  createLeadStageSchema,
  updateLeadStageSchema,
  toggleStageActiveSchema,
  reorderStagesSchema,
  listLeadStagesQuerySchema,
} from './lead-stages.schema';

const router = Router();

// All routes require authentication
router.use(authenticate);

/**
 * @route  GET /api/v1/lead-stages
 * @access All authenticated users (for dropdown population)
 */
router.get(
  '/',
  validate(listLeadStagesQuerySchema, 'query'),
  leadStagesController.list,
);

/**
 * @route  PATCH /api/v1/lead-stages/reorder
 * @access SUPER_ADMIN, ADMIN
 * @note   Must be defined before /:id routes to avoid param conflicts
 */
router.patch(
  '/reorder',
  authorize(Role.SUPER_ADMIN, Role.ADMIN),
  validate(reorderStagesSchema),
  auditLog({ action: AuditAction.UPDATE, resource: 'lead_stages' }),
  leadStagesController.reorder,
);

/**
 * @route  GET /api/v1/lead-stages/:id
 * @access All authenticated users
 */
router.get('/:id', leadStagesController.getById);

/**
 * @route  POST /api/v1/lead-stages
 * @access SUPER_ADMIN, ADMIN
 */
router.post(
  '/',
  authorize(Role.SUPER_ADMIN, Role.ADMIN),
  validate(createLeadStageSchema),
  auditLog({ action: AuditAction.CREATE, resource: 'lead_stages' }),
  leadStagesController.create,
);

/**
 * @route  PATCH /api/v1/lead-stages/:id
 * @access SUPER_ADMIN, ADMIN
 */
router.patch(
  '/:id',
  authorize(Role.SUPER_ADMIN, Role.ADMIN),
  validate(updateLeadStageSchema),
  auditLog({ action: AuditAction.UPDATE, resource: 'lead_stages' }),
  leadStagesController.update,
);

/**
 * @route  PATCH /api/v1/lead-stages/:id/activate
 * @access SUPER_ADMIN, ADMIN
 */
router.patch(
  '/:id/activate',
  authorize(Role.SUPER_ADMIN, Role.ADMIN),
  validate(toggleStageActiveSchema),
  auditLog({ action: AuditAction.UPDATE, resource: 'lead_stages' }),
  leadStagesController.toggleActive,
);

/**
 * @route  DELETE /api/v1/lead-stages/:id
 * @access SUPER_ADMIN, ADMIN
 */
router.delete(
  '/:id',
  authorize(Role.SUPER_ADMIN, Role.ADMIN),
  auditLog({ action: AuditAction.DELETE, resource: 'lead_stages' }),
  leadStagesController.delete,
);

export { router as leadStagesRouter };
