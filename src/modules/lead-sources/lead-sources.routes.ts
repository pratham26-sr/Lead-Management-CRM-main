import { Router } from 'express';
import { Role, AuditAction } from '@prisma/client';

import { authenticate } from '../../core/middleware/authenticate.middleware';
import { authorize } from '../../core/middleware/authorize.middleware';
import { validate } from '../../core/middleware/validate.middleware';
import { auditLog } from '../../core/middleware/auditLogger.middleware';
import { leadSourcesController } from './lead-sources.controller';
import {
  createLeadSourceSchema,
  updateLeadSourceSchema,
  toggleActiveSchema,
  listLeadSourcesQuerySchema,
} from './lead-sources.schema';

const router = Router();

// All routes require authentication
router.use(authenticate);

/**
 * @route  GET /api/v1/lead-sources
 * @access All authenticated users (for dropdown population)
 */
router.get(
  '/',
  validate(listLeadSourcesQuerySchema, 'query'),
  leadSourcesController.list,
);

/**
 * @route  GET /api/v1/lead-sources/:id
 * @access All authenticated users
 */
router.get('/:id', leadSourcesController.getById);

/**
 * @route  POST /api/v1/lead-sources
 * @access SUPER_ADMIN, ADMIN
 */
router.post(
  '/',
  authorize(Role.SUPER_ADMIN, Role.ADMIN),
  validate(createLeadSourceSchema),
  auditLog({ action: AuditAction.CREATE, resource: 'lead_sources' }),
  leadSourcesController.create,
);

/**
 * @route  PATCH /api/v1/lead-sources/:id
 * @access SUPER_ADMIN, ADMIN
 */
router.patch(
  '/:id',
  authorize(Role.SUPER_ADMIN, Role.ADMIN),
  validate(updateLeadSourceSchema),
  auditLog({ action: AuditAction.UPDATE, resource: 'lead_sources' }),
  leadSourcesController.update,
);

/**
 * @route  PATCH /api/v1/lead-sources/:id/activate
 * @access SUPER_ADMIN, ADMIN
 */
router.patch(
  '/:id/activate',
  authorize(Role.SUPER_ADMIN, Role.ADMIN),
  validate(toggleActiveSchema),
  auditLog({ action: AuditAction.UPDATE, resource: 'lead_sources' }),
  leadSourcesController.toggleActive,
);

/**
 * @route  DELETE /api/v1/lead-sources/:id
 * @access SUPER_ADMIN, ADMIN
 */
router.delete(
  '/:id',
  authorize(Role.SUPER_ADMIN, Role.ADMIN),
  auditLog({ action: AuditAction.DELETE, resource: 'lead_sources' }),
  leadSourcesController.delete,
);

export { router as leadSourcesRouter };
