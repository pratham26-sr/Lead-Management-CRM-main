import { Router } from 'express';
import { AuditAction } from '@prisma/client';

import { authenticate } from '../../core/middleware/authenticate.middleware';
import { validate } from '../../core/middleware/validate.middleware';
import { authRateLimiter } from '../../core/middleware/rateLimiter.middleware';
import { auditLog } from '../../core/middleware/auditLogger.middleware';
import { authController } from './auth.controller';
import { registerSchema, loginSchema, changePasswordSchema } from './auth.schema';

const router = Router();

/**
 * @route  POST /api/v1/auth/register
 * @access Public
 */
router.post(
  '/register',
  authRateLimiter,
  validate(registerSchema),
  auditLog({ action: AuditAction.REGISTER, resource: 'auth' }),
  authController.register,
);

/**
 * @route  POST /api/v1/auth/login
 * @access Public
 */
router.post(
  '/login',
  authRateLimiter,
  validate(loginSchema),
  auditLog({ action: AuditAction.LOGIN, resource: 'auth' }),
  authController.login,
);

/**
 * @route  POST /api/v1/auth/refresh
 * @access Public (uses HTTP-only cookie)
 */
router.post('/refresh', authRateLimiter, authController.refresh);

/**
 * @route  POST /api/v1/auth/logout
 * @access Protected
 */
router.post(
  '/logout',
  authenticate,
  auditLog({ action: AuditAction.LOGOUT, resource: 'auth' }),
  authController.logout,
);

/**
 * @route  GET /api/v1/auth/me
 * @access Protected
 */
router.get('/me', authenticate, authController.getMe);

/**
 * @route  PATCH /api/v1/auth/change-password
 * @access Protected
 */
router.patch(
  '/change-password',
  authenticate,
  validate(changePasswordSchema),
  auditLog({ action: AuditAction.PASSWORD_CHANGE, resource: 'auth' }),
  authController.changePassword,
);

export { router as authRouter };
