import { Request, Response, NextFunction } from 'express';
import { NotFoundError } from '../errors/HttpErrors';

/**
 * 404 Not Found handler.
 * Must be placed BEFORE the error handler but AFTER all routes.
 */
export const notFoundHandler = (req: Request, _res: Response, next: NextFunction): void => {
  next(new NotFoundError(`Route not found: ${req.method} ${req.originalUrl}`));
};
