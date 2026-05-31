import { Router } from 'express';
import { Role } from '@prisma/client';
import { AuditAction } from '@prisma/client';

import { authenticate } from '../../core/middleware/authenticate.middleware';
import { authorize, authorizeOwnerOrRole } from '../../core/middleware/authorize.middleware';
import { validate } from '../../core/middleware/validate.middleware';
import { auditLog } from '../../core/middleware/auditLogger.middleware';
import { usersController } from './users.controller';
import {
  createUserSchema,
  updateUserSchema,
  updateUserRoleSchema,
  listUsersQuerySchema,
} from './users.schema';

const router = Router();

// All routes require authentication
router.use(authenticate);

/**
 * @route  GET /api/v1/users/stats
 * @access SUPER_ADMIN, ADMIN
 */
router.get(
  '/stats',
  authorize(Role.SUPER_ADMIN, Role.ADMIN),
  usersController.getStats,
);

/**
 * @route  GET /api/v1/users
 * @access SUPER_ADMIN, ADMIN
 */
router.get(
  '/',
  authorize(Role.SUPER_ADMIN, Role.ADMIN),
  validate(listUsersQuerySchema, 'query'),
  usersController.list,
);

/**
 * @route  GET /api/v1/users/:id
 * @access SUPER_ADMIN, ADMIN, or the user themselves
 */
router.get(
  '/:id',
  authorizeOwnerOrRole('id', Role.SUPER_ADMIN, Role.ADMIN),
  usersController.getById,
);

/**
 * @route  POST /api/v1/users
 * @access SUPER_ADMIN, ADMIN
 */
router.post(
  '/',
  authorize(Role.SUPER_ADMIN, Role.ADMIN),
  validate(createUserSchema),
  auditLog({ action: AuditAction.CREATE, resource: 'users' }),
  usersController.create,
);

/**
 * @route  PATCH /api/v1/users/:id
 * @access SUPER_ADMIN, ADMIN, or the user themselves
 */
router.patch(
  '/:id',
  authorizeOwnerOrRole('id', Role.SUPER_ADMIN, Role.ADMIN),
  validate(updateUserSchema),
  auditLog({ action: AuditAction.UPDATE, resource: 'users' }),
  usersController.update,
);

/**
 * @route  PATCH /api/v1/users/:id/role
 * @access SUPER_ADMIN only
 */
router.patch(
  '/:id/role',
  authorize(Role.SUPER_ADMIN),
  validate(updateUserRoleSchema),
  auditLog({ action: AuditAction.ROLE_CHANGE, resource: 'users' }),
  usersController.updateRole,
);

/**
 * @route  DELETE /api/v1/users/:id
 * @access SUPER_ADMIN only
 */
router.delete(
  '/:id',
  authorize(Role.SUPER_ADMIN),
  auditLog({ action: AuditAction.DELETE, resource: 'users' }),
  usersController.delete,
);

export { router as usersRouter };
