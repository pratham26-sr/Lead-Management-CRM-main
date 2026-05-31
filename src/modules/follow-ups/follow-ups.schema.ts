import { z } from 'zod';

export const createFollowUpSchema = z.object({
  leadId: z.string().uuid(),
  assignedUserId: z.string().uuid(),
  followUpDate: z.string().datetime(),
  notes: z.string().max(5000).optional().nullable(),
});

export const updateFollowUpSchema = z.object({
  followUpDate: z.string().datetime().optional(),
  status: z.enum(['PENDING', 'COMPLETED', 'MISSED']).optional(),
  notes: z.string().max(5000).optional().nullable(),
});

export const listFollowUpsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  leadId: z.string().uuid().optional(),
  assignedUserId: z.string().uuid().optional(),
  status: z.enum(['PENDING', 'COMPLETED', 'MISSED']).optional(),
  dueToday: z.preprocess((val) => val === 'true' || val === true, z.boolean()).optional(),
  sortBy: z.enum(['createdAt', 'updatedAt', 'followUpDate']).default('followUpDate'),
  sortOrder: z.enum(['asc', 'desc']).default('asc'),
});

export type CreateFollowUpInput = z.infer<typeof createFollowUpSchema>;
export type UpdateFollowUpInput = z.infer<typeof updateFollowUpSchema>;
export type ListFollowUpsQuery = z.infer<typeof listFollowUpsQuerySchema>;
