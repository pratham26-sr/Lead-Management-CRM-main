import { Response } from 'express';
import { StatusCodes } from 'http-status-codes';

import { ApiResponse } from '../types/common';
import { PaginationMeta } from '../types/pagination';

/**
 * Sends a standard success response.
 */
export function sendSuccess<T>(
  res: Response,
  data: T,
  message = 'Success',
  statusCode = StatusCodes.OK,
): Response {
  const response: ApiResponse<T> = {
    success: true,
    message,
    data,
  };
  return res.status(statusCode).json(response);
}

/**
 * Sends a paginated response with metadata.
 */
export function sendPaginated<T>(
  res: Response,
  data: T[],
  meta: PaginationMeta,
  message = 'Success',
): Response {
  return res.status(StatusCodes.OK).json({
    success: true,
    message,
    data,
    meta,
  });
}

/**
 * Sends a 201 Created response.
 */
export function sendCreated<T>(res: Response, data: T, message = 'Created successfully'): Response {
  return sendSuccess(res, data, message, StatusCodes.CREATED);
}

/**
 * Sends a 204 No Content response.
 */
export function sendNoContent(res: Response): Response {
  return res.status(StatusCodes.NO_CONTENT).send();
}
