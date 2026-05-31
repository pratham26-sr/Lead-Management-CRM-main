import { PaginationMeta, PaginationOptions, PaginationQuery } from '../types/pagination';

/**
 * Parses pagination query parameters and returns skip/limit for Prisma.
 */
export function parsePagination(query: PaginationQuery): PaginationOptions {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

/**
 * Builds pagination metadata from total count and options.
 */
export function buildPaginationMeta(total: number, options: PaginationOptions): PaginationMeta {
  const totalPages = Math.ceil(total / options.limit);
  return {
    total,
    page: options.page,
    limit: options.limit,
    totalPages,
    hasNextPage: options.page < totalPages,
    hasPrevPage: options.page > 1,
  };
}

/**
 * Validates sort order to prevent injection.
 */
export function parseSortOrder(order?: string): 'asc' | 'desc' {
  return order === 'desc' ? 'desc' : 'asc';
}
