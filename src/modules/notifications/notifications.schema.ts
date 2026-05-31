import { z } from 'zod';

export const listNotificationsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  isRead: z.preprocess((val) => val === 'true' || (val === 'false' ? false : val === true ? true : undefined), z.boolean().optional()).optional(),
});

export type ListNotificationsQuery = z.infer<typeof listNotificationsQuerySchema>;
