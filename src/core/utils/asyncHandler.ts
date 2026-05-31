import { Request, Response, NextFunction } from 'express';

/**
 * Wraps an async route handler to automatically catch errors and
 * pass them to Express's next() error handler.
 * Eliminates the need for try/catch in every controller.
 */
export const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<void | Response>) =>
  (req: Request, res: Response, next: NextFunction): void => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
