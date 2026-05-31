import { AuditAction, Prisma } from '@prisma/client';
import { Request, Response, NextFunction } from 'express';

import { logger } from '../../shared/logger';
import { prisma } from '../../shared/prisma.client';

export interface AuditLogOptions {
  action: AuditAction;
  resource: string;
  getResourceId?: (req: Request, res: Response) => string | undefined;
}

/**
 * Derive a Prisma model name from the request URL path segment.
 * Returns undefined when the resource type cannot be determined.
 */
function resolveModelName(url: string): string | undefined {
  if (url.includes('/leads/')) return 'lead';
  if (url.includes('/campaigns/')) return 'campaign';
  if (url.includes('/users/')) return 'user';
  if (url.includes('/follow-ups/')) return 'followUp';
  if (url.includes('/lead-sources/')) return 'leadSource';
  if (url.includes('/lead-stages/')) return 'leadStage';
  if (url.includes('/notifications/')) return 'notification';
  return undefined;
}

/**
 * Fetch the current DB state for a resource identified by model name + id.
 * Returns undefined on any failure so that the audit log is never blocked.
 */
async function fetchOldValues(
  modelName: string,
  id: string,
): Promise<Prisma.InputJsonValue | undefined> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const delegate = (prisma as any)[modelName];
    if (!delegate?.findUnique) return undefined;
    const record = await delegate.findUnique({ where: { id } });
    if (!record) return undefined;
    return JSON.parse(JSON.stringify(record)) as Prisma.InputJsonValue;
  } catch {
    return undefined;
  }
}

/**
 * Audit logger middleware factory.
 * Creates an immutable audit log entry after each write operation.
 * Uses response interception to capture the response body for resourceId.
 * For PATCH/PUT/DELETE requests with req.params.id, captures oldValues from DB
 * before the handler runs.
 *
 * @example
 * router.post('/', authenticate, auditLog({ action: AuditAction.CREATE, resource: 'leads' }), handler)
 */
export const auditLog =
  (options: AuditLogOptions) =>
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    let oldValues: Prisma.InputJsonValue | undefined;

    // Capture current resource state for mutating operations that target a specific record
    const isMutatingWithId =
      ['PATCH', 'PUT', 'DELETE'].includes(req.method) && !!req.params.id;

    if (isMutatingWithId) {
      try {
        const modelName = resolveModelName(req.originalUrl);
        if (modelName) {
          oldValues = await fetchOldValues(modelName, req.params.id);
        }
      } catch {
        // Failure to fetch oldValues must never block the request
      }
    }

    // Capture the original json method
    const originalJson = res.json.bind(res);

    res.json = function (body: unknown) {
      // Write audit log asynchronously after response
      void writeAuditLog(req, res, body, options, oldValues);
      return originalJson(body);
    };

    next();
  };

async function writeAuditLog(
  req: Request,
  res: Response,
  responseBody: unknown,
  options: AuditLogOptions,
  oldValues: Prisma.InputJsonValue | undefined,
): Promise<void> {
  try {
    const resourceId =
      options.getResourceId?.(req, res) ??
      req.params.id ??
      (responseBody as Record<string, { id?: string }>)?.data?.id ??
      undefined;

    // Safely serialize request body to JSON-compatible format
    const newValues: Prisma.InputJsonValue | undefined = req.body
      ? (JSON.parse(JSON.stringify(req.body as Record<string, unknown>)) as Prisma.InputJsonValue)
      : undefined;

    const metadata: Prisma.InputJsonValue = JSON.parse(
      JSON.stringify({
        method: req.method,
        path: req.originalUrl,
        requestId: req.requestId ?? null,
      }),
    ) as Prisma.InputJsonValue;

    await prisma.auditLog.create({
      data: {
        userId: req.user?.id ?? null,
        action: options.action,
        resource: options.resource,
        resourceId: resourceId ?? null,
        oldValues: oldValues ?? null,
        newValues,
        ipAddress: getClientIp(req),
        userAgent: req.headers['user-agent'] ?? null,
        statusCode: res.statusCode,
        metadata,
      },
    });
  } catch (error) {
    // Never let audit logging failure crash the request
    logger.error('Audit log write failed', { error, action: options.action });
  }
}

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string') {
    return forwarded.split(',')[0].trim();
  }
  return req.socket.remoteAddress ?? 'unknown';
}
