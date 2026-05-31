import { Role } from '@prisma/client';
import { Request, Response, NextFunction } from 'express';

import { ForbiddenError, UnauthorizedError } from '../errors/HttpErrors';

/**
 * Authorization middleware factory.
 * Returns a middleware that checks if the authenticated user has the required role(s).
 *
 * @example
 * router.get('/admin', authenticate, authorize(Role.SUPER_ADMIN, Role.ADMIN), handler)
 */
export const authorize =
  (...allowedRoles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    if (!allowedRoles.includes(req.user.role)) {
      throw new ForbiddenError(
        `Access denied. Required roles: ${allowedRoles.join(', ')}. Your role: ${req.user.role}`,
      );
    }

    next();
  };

/**
 * Middleware to check if user is accessing their own resource OR has elevated role.
 * Used for self-service endpoints (e.g., a user editing their own profile).
 */
export const authorizeOwnerOrRole =
  (paramIdField: string, ...adminRoles: Role[]) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }

    const resourceId = req.params[paramIdField];
    const isOwner = req.user.id === resourceId;
    const hasRole = adminRoles.includes(req.user.role);

    if (!isOwner && !hasRole) {
      throw new ForbiddenError('Access denied. You can only access your own resources.');
    }

    next();
  };
