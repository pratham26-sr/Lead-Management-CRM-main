import { z } from 'zod';
import { QualificationStatus, AICallStatus } from '@prisma/client';

export const createLeadSchema = z.object({
  title: z.string().max(200).trim().optional(),
  leadName: z.string().min(1).max(200).trim(),
  companyName: z.string().max(200).trim().optional(),
  mobileNumber: z.string().min(5).max(20).trim().regex(/^\+?[0-9\-\s]{5,20}$/, 'Invalid mobile number format'),
  alternateMobileNumber: z.string().max(20).trim().optional(),
  email: z.preprocess((val) => (val === '' ? undefined : val), z.string().email().toLowerCase().trim().optional().nullable()),
  city: z.string().max(100).trim().optional(),
  state: z.string().max(100).trim().optional(),
  country: z.string().max(100).trim().optional(),
  businessType: z.string().max(100).trim().optional(),
  requirementType: z.string().max(100).trim().optional(),
  currentProcess: z.string().max(200).trim().optional(),
  budget: z.number().min(0).optional(),
  timeline: z.string().max(100).trim().optional(),
  expectedCloseDate: z.string().datetime().optional(),
  remarks: z.string().max(5000).optional(),
  description: z.string().max(5000).optional(),
  
  qualificationStatus: z.nativeEnum(QualificationStatus).optional(),
  aiCallStatus: z.nativeEnum(AICallStatus).optional(),
  priority: z.string().max(50).default('MEDIUM'),
  
  campaignId: z.string().uuid().optional(),
  campaignName: z.string().max(200).trim().optional(),
  assignedToId: z.string().uuid().optional(),
  leadSourceId: z.string().uuid().optional(),
  leadStageId: z.string().uuid().optional(),
  
  tags: z.array(z.string().max(50)).max(10).default([]),
});

export const updateLeadSchema = z.object({
  title: z.string().max(200).trim().nullable().optional(),
  leadName: z.string().min(1).max(200).trim().optional(),
  companyName: z.string().max(200).trim().nullable().optional(),
  mobileNumber: z.string().max(20).trim().optional(),
  alternateMobileNumber: z.string().max(20).trim().nullable().optional(),
  email: z.preprocess((val) => (val === '' ? null : val), z.string().email().toLowerCase().trim().nullable().optional()),
  city: z.string().max(100).trim().nullable().optional(),
  state: z.string().max(100).trim().nullable().optional(),
  country: z.string().max(100).trim().nullable().optional(),
  businessType: z.string().max(100).trim().nullable().optional(),
  requirementType: z.string().max(100).trim().nullable().optional(),
  currentProcess: z.string().max(200).trim().nullable().optional(),
  budget: z.number().min(0).nullable().optional(),
  timeline: z.string().max(100).trim().nullable().optional(),
  expectedCloseDate: z.string().datetime().nullable().optional(),
  remarks: z.string().max(5000).nullable().optional(),
  description: z.string().max(5000).nullable().optional(),
  
  qualificationStatus: z.nativeEnum(QualificationStatus).nullable().optional(),
  aiCallStatus: z.nativeEnum(AICallStatus).nullable().optional(),
  priority: z.string().max(50).optional(),
  
  campaignId: z.string().uuid().nullable().optional(),
  campaignName: z.string().max(200).trim().nullable().optional(),
  assignedToId: z.string().uuid().nullable().optional(),
  leadSourceId: z.string().uuid().nullable().optional(),
  leadStageId: z.string().uuid().nullable().optional(),
  lostReason: z.string().optional().nullable(),
});

export const assignLeadSchema = z.object({
  assignedToId: z.string().uuid().nullable(),
});

export const updateLeadTagsSchema = z.object({
  tags: z.array(z.string().max(50)).max(10),
});

export const listLeadsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().trim().optional(),
  qualificationStatus: z.nativeEnum(QualificationStatus).optional(),
  aiCallStatus: z.nativeEnum(AICallStatus).optional(),
  priority: z.string().optional(),
  assignedToId: z.string().uuid().optional(),
  createdById: z.string().uuid().optional(),
  campaignId: z.string().uuid().optional(),
  leadSourceId: z.string().uuid().optional(),
  leadStageId: z.string().uuid().optional(),
  country: z.string().trim().optional(),
  minValue: z.coerce.number().min(0).optional(),
  maxValue: z.coerce.number().min(0).optional(),
  tags: z.string().optional(),
  sortBy: z.enum(['createdAt', 'updatedAt', 'budget', 'priority', 'leadName', 'expectedCloseDate']).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export type CreateLeadInput = z.infer<typeof createLeadSchema>;
export type UpdateLeadInput = z.infer<typeof updateLeadSchema>;
export type AssignLeadInput = z.infer<typeof assignLeadSchema>;
export type UpdateLeadTagsInput = z.infer<typeof updateLeadTagsSchema>;
export type ListLeadsQuery = z.infer<typeof listLeadsQuerySchema>;
