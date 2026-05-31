import { StatusCodes } from 'http-status-codes';

import { AppError, ValidationErrorItem } from './AppError';

export class BadRequestError extends AppError {
  constructor(message = 'Bad Request', errors?: ValidationErrorItem[]) {
    super(message, StatusCodes.BAD_REQUEST, { isOperational: true, errors });
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Unauthorized') {
    super(message, StatusCodes.UNAUTHORIZED, { isOperational: true, code: 'UNAUTHORIZED' });
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'Forbidden — Insufficient permissions') {
    super(message, StatusCodes.FORBIDDEN, { isOperational: true, code: 'FORBIDDEN' });
  }
}

export class NotFoundError extends AppError {
  constructor(resource = 'Resource') {
    super(`${resource} not found`, StatusCodes.NOT_FOUND, { isOperational: true });
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Resource already exists') {
    super(message, StatusCodes.CONFLICT, { isOperational: true, code: 'CONFLICT' });
  }
}

export class ValidationError extends AppError {
  constructor(errors: ValidationErrorItem[]) {
    super('Validation failed', StatusCodes.UNPROCESSABLE_ENTITY, {
      isOperational: true,
      errors,
      code: 'VALIDATION_ERROR',
    });
  }
}

export class TooManyRequestsError extends AppError {
  constructor(message = 'Too many requests, please try again later') {
    super(message, StatusCodes.TOO_MANY_REQUESTS, { isOperational: true });
  }
}

export class InternalServerError extends AppError {
  constructor(message = 'Internal Server Error') {
    super(message, StatusCodes.INTERNAL_SERVER_ERROR, { isOperational: false });
  }
}

export class ServiceUnavailableError extends AppError {
  constructor(message = 'Service temporarily unavailable') {
    super(message, StatusCodes.SERVICE_UNAVAILABLE, { isOperational: true });
  }
}

export class TokenExpiredError extends AppError {
  constructor(message = 'Token has expired') {
    super(message, StatusCodes.UNAUTHORIZED, { isOperational: true, code: 'TOKEN_EXPIRED' });
  }
}

export class InvalidTokenError extends AppError {
  constructor(message = 'Invalid token') {
    super(message, StatusCodes.UNAUTHORIZED, { isOperational: true, code: 'INVALID_TOKEN' });
  }
}
