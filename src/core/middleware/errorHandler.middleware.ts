import { Request, Response, NextFunction } from 'express';
import { StatusCodes } from 'http-status-codes';

import { env } from '../../config/app.config';
import { AppError } from '../errors/AppError';
import { logger } from '../../shared/logger';

/**
 * Centralized error handler middleware.
 * Must be the LAST middleware registered in app.ts.
 * Handles all operational and programming errors uniformly.
 */
export const errorHandler = (
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction,
): Response => {
  // ─── Operational Errors (known, expected) ────────────────────────────────
  if (err instanceof AppError) {
    // Log at appropriate level based on severity
    const logLevel = err.statusCode >= 500 ? 'error' : 'warn';
    logger[logLevel](`[${err.statusCode}] ${err.message}`, {
      code: err.code,
      path: req.originalUrl,
      method: req.method,
      requestId: req.requestId,
      userId: req.user?.id,
      errors: err.errors,
    });

    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      code: err.code,
      ...(err.errors && { errors: err.errors }),
      ...(env.NODE_ENV === 'development' && { stack: err.stack }),
    });
  }

  // ─── Prisma Errors ────────────────────────────────────────────────────────
  if (err.name === 'PrismaClientKnownRequestError') {
    return handlePrismaError(err as PrismaKnownError, req, res);
  }

  // ─── JWT Errors (if not caught in middleware) ─────────────────────────────
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(StatusCodes.UNAUTHORIZED).json({
      success: false,
      message: 'Invalid or expired token',
      code: 'INVALID_TOKEN',
    });
  }

  // ─── Unknown / Programming Errors ────────────────────────────────────────
  logger.error('Unhandled error', {
    error: err.message,
    stack: err.stack,
    path: req.originalUrl,
    method: req.method,
    requestId: req.requestId,
  });

  return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
    success: false,
    message: env.NODE_ENV === 'production' ? 'An unexpected error occurred' : err.message,
    ...(env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

interface PrismaKnownError extends Error {
  code: string;
  meta?: { target?: string[] };
}

function handlePrismaError(err: PrismaKnownError, req: Request, res: Response): Response {
  logger.warn('Prisma error', { code: err.code, meta: err.meta, path: req.originalUrl });

  switch (err.code) {
    case 'P2002': {
      const field = err.meta?.target?.[0] ?? 'field';
      return res.status(StatusCodes.CONFLICT).json({
        success: false,
        message: `A record with this ${field} already exists`,
        code: 'CONFLICT',
      });
    }
    case 'P2025':
      return res.status(StatusCodes.NOT_FOUND).json({
        success: false,
        message: 'Record not found',
        code: 'NOT_FOUND',
      });
    case 'P2003':
      return res.status(StatusCodes.BAD_REQUEST).json({
        success: false,
        message: 'Related record not found',
        code: 'FOREIGN_KEY_VIOLATION',
      });
    default:
      return res.status(StatusCodes.INTERNAL_SERVER_ERROR).json({
        success: false,
        message: 'Database error occurred',
        code: 'DB_ERROR',
      });
  }
}
