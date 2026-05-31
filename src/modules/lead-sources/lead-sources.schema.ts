import { z } from 'zod';

// ─── Create Lead Source ───────────────────────────────────────────────────────
export const createLeadSourceSchema = z.object({
  name: z.string().min(2).max(100).trim(),
  description: z.string().max(500).trim().optional(),
});

// ─── Update Lead Source ───────────────────────────────────────────────────────
export const updateLeadSourceSchema = z.object({
  name: z.string().min(2).max(100).trim().optional(),
  description: z.string().max(500).trim().nullable().optional(),
});

// ─── Toggle Active Status ─────────────────────────────────────────────────────
export const toggleActiveSchema = z.object({
  isActive: z.boolean(),
});

// ─── List Lead Sources Query ──────────────────────────────────────────────────
export const listLeadSourcesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  isActive: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
  sortBy: z.enum(['createdAt', 'name']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

// ─── Inferred Types ───────────────────────────────────────────────────────────
export type CreateLeadSourceInput = z.infer<typeof createLeadSourceSchema>;
export type UpdateLeadSourceInput = z.infer<typeof updateLeadSourceSchema>;
export type ToggleActiveInput = z.infer<typeof toggleActiveSchema>;
export type ListLeadSourcesQuery = z.infer<typeof listLeadSourcesQuerySchema>;
