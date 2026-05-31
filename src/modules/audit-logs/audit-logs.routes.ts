import { Router } from 'express';
import { Role } from '@prisma/client';

import { authenticate } from '../../core/middleware/authenticate.middleware';
import { authorize } from '../../core/middleware/authorize.middleware';
import { auditLogsController } from './audit-logs.controller';

const router = Router();

/**
 * @route  GET /api/v1/audit-logs
 * @access SUPER_ADMIN, ADMIN
 */
router.get(
  '/',
  authenticate,
  authorize(Role.SUPER_ADMIN, Role.ADMIN),
  auditLogsController.list,
);

export { router as auditLogsRouter };
