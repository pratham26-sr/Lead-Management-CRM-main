import { z } from 'zod';
import { ActivityType } from '@prisma/client';

// ─── Create Activity ──────────────────────────────────────────────────────────
export const createActivitySchema = z.object({
  type: z.nativeEnum(ActivityType),
  title: z.string().min(1).max(300).trim(),
  description: z.string().max(5000).optional(),
  metadata: z.record(z.unknown()).optional(),
  scheduledAt: z.string().datetime().optional(),
  completedAt: z.string().datetime().optional(),
  durationMin: z.number().int().min(0).max(1440).optional(),
  isInternal: z.boolean().default(false),
});

// ─── Update Activity ──────────────────────────────────────────────────────────
export const updateActivitySchema = z.object({
  title: z.string().min(1).max(300).trim().optional(),
  description: z.string().max(5000).nullable().optional(),
  scheduledAt: z.string().datetime().nullable().optional(),
  completedAt: z.string().datetime().nullable().optional(),
  durationMin: z.number().int().min(0).nullable().optional(),
  isInternal: z.boolean().optional(),
});

// ─── List Activities Query ────────────────────────────────────────────────────
export const listActivitiesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  type: z.nativeEnum(ActivityType).optional(),
  isInternal: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

// ─── Inferred Types ───────────────────────────────────────────────────────────
export type CreateActivityInput = z.infer<typeof createActivitySchema>;
export type UpdateActivityInput = z.infer<typeof updateActivitySchema>;
export type ListActivitiesQuery = z.infer<typeof listActivitiesQuerySchema>;
