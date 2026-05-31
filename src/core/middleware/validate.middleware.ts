import { Request, Response, NextFunction } from 'express';
import { z, ZodTypeAny, ZodError } from 'zod';

import { ValidationError } from '../errors/HttpErrors';
import { ValidationErrorItem } from '../errors/AppError';

type ValidationTarget = 'body' | 'query' | 'params';

/**
 * Zod validation middleware factory.
 * Validates request body, query, or params against a Zod schema.
 * Unknown fields are stripped by default.
 *
 * @example
 * router.post('/', validate(createLeadSchema), controller.create)
 * router.get('/', validate(listQuerySchema, 'query'), controller.list)
 */
export const validate =
  (schema: ZodTypeAny, target: ValidationTarget = 'body') =>
  (req: Request, _res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req[target]) as z.SafeParseReturnType<unknown, unknown>;

    if (!result.success) {
      const errors = formatZodErrors(result.error);
      throw new ValidationError(errors);
    }

    // Replace target with validated (and stripped) data
    req[target] = result.data as typeof req[typeof target];

    next();
  };

/**
 * Formats ZodError into our ValidationErrorItem format.
 */
function formatZodErrors(error: ZodError): ValidationErrorItem[] {
  return error.errors.map((err) => ({
    field: err.path.join('.') || 'unknown',
    message: err.message,
  }));
}
