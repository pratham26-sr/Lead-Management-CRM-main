import { z } from 'zod';

// ─── Create Lead Stage ────────────────────────────────────────────────────────
export const createLeadStageSchema = z.object({
  name: z.string().min(2).max(100).trim(),
  sequence: z.number().int().min(0).default(0),
});

// ─── Update Lead Stage ────────────────────────────────────────────────────────
export const updateLeadStageSchema = z.object({
  name: z.string().min(2).max(100).trim().optional(),
  sequence: z.number().int().min(0).optional(),
});

// ─── Toggle Active Status ─────────────────────────────────────────────────────
export const toggleStageActiveSchema = z.object({
  isActive: z.boolean(),
});

// ─── Reorder Stages ───────────────────────────────────────────────────────────
export const reorderStagesSchema = z.object({
  stages: z
    .array(
      z.object({
        id: z.string().uuid(),
        sequence: z.number().int().min(0),
      }),
    )
    .min(1)
    .max(100),
});

// ─── List Lead Stages Query ──────────────────────────────────────────────────
export const listLeadStagesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  search: z.string().trim().optional(),
  isActive: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
  sortBy: z.enum(['sequence', 'createdAt', 'name']).default('sequence'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
});

// ─── Inferred Types ───────────────────────────────────────────────────────────
export type CreateLeadStageInput = z.infer<typeof createLeadStageSchema>;
export type UpdateLeadStageInput = z.infer<typeof updateLeadStageSchema>;
export type ToggleStageActiveInput = z.infer<typeof toggleStageActiveSchema>;
export type ReorderStagesInput = z.infer<typeof reorderStagesSchema>;
export type ListLeadStagesQuery = z.infer<typeof listLeadStagesQuerySchema>;
