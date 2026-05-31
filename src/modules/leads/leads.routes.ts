import { Router } from 'express';
import { Role, AuditAction } from '@prisma/client';
import multer from 'multer';

import { authenticate } from '../../core/middleware/authenticate.middleware';
import { authorize } from '../../core/middleware/authorize.middleware';
import { validate } from '../../core/middleware/validate.middleware';
import { auditLog } from '../../core/middleware/auditLogger.middleware';
import { leadsController } from './leads.controller';
import {
  createLeadSchema,
  updateLeadSchema,
  assignLeadSchema,
  updateLeadTagsSchema,
  listLeadsQuerySchema,
} from './leads.schema';
import { createActivitySchema, listActivitiesQuerySchema } from '../lead-activities/lead-activities.schema';

const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = [
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'application/vnd.ms-excel',
    ];
    cb(null, allowed.includes(file.mimetype));
  },
});

// All routes require authentication
router.use(authenticate);

// ─── Static / Specific Endpoints (MUST be registered before parametric /:id routes) ───

/**
 * @route  GET /api/v1/leads/check-mobile
 * @access All authenticated users
 */
router.get('/check-mobile', leadsController.checkMobile);

/**
 * @route  GET /api/v1/leads/pipeline/stats
 * @access All authenticated users
 */
router.get('/pipeline/stats', leadsController.getStats);

/**
 * @route  GET /api/v1/leads/upload/template
 * @access All authenticated users
 */
router.get('/upload/template', leadsController.downloadTemplate);

/**
 * @route  POST /api/v1/leads/upload/preview
 * @access SUPER_ADMIN, ADMIN
 */
router.post(
  '/upload/preview',
  authorize(Role.SUPER_ADMIN, Role.ADMIN),
  upload.single('file'),
  leadsController.previewUpload
);

/**
 * @route  POST /api/v1/leads/upload/confirm
 * @access SUPER_ADMIN, ADMIN
 */
router.post(
  '/upload/confirm',
  authorize(Role.SUPER_ADMIN, Role.ADMIN),
  upload.single('file'),
  leadsController.confirmUpload
);

// ─── Parameterized / Standard CRUD Routes ───

/**
 * @route  GET /api/v1/leads
 * @access All authenticated users (SALES_USER sees only assigned)
 */
router.get('/', validate(listLeadsQuerySchema, 'query'), leadsController.list);

/**
 * @route  GET /api/v1/leads/:id
 * @access All authenticated users (SALES_USER restricted to assigned)
 */
router.get('/:id', leadsController.getById);

/**
 * @route  POST /api/v1/leads
 * @access All authenticated users
 */
router.post(
  '/',
  validate(createLeadSchema),
  auditLog({ action: AuditAction.CREATE, resource: 'leads' }),
  leadsController.create,
);

/**
 * @route  PATCH /api/v1/leads/:id
 * @access All authenticated users (SALES_USER restricted to assigned)
 */
router.patch(
  '/:id',
  validate(updateLeadSchema),
  auditLog({ action: AuditAction.UPDATE, resource: 'leads' }),
  leadsController.update,
);

/**
 * @route  PATCH /api/v1/leads/:id/assign
 * @access SUPER_ADMIN, ADMIN
 */
router.patch(
  '/:id/assign',
  authorize(Role.SUPER_ADMIN, Role.ADMIN),
  validate(assignLeadSchema),
  auditLog({ action: AuditAction.LEAD_ASSIGN, resource: 'leads' }),
  leadsController.assign,
);

/**
 * @route  PATCH /api/v1/leads/:id/convert
 * @access SUPER_ADMIN, ADMIN
 */
router.patch(
  '/:id/convert',
  authorize(Role.SUPER_ADMIN, Role.ADMIN),
  auditLog({ action: AuditAction.LEAD_STATUS_CHANGE, resource: 'leads' }),
  leadsController.convert,
);

/**
 * @route  PATCH /api/v1/leads/:id/lost
 * @access SUPER_ADMIN, ADMIN
 */
router.patch(
  '/:id/lost',
  authorize(Role.SUPER_ADMIN, Role.ADMIN),
  auditLog({ action: AuditAction.LEAD_STATUS_CHANGE, resource: 'leads' }),
  leadsController.lost,
);

/**
 * @route  PUT /api/v1/leads/:id/tags
 * @access SUPER_ADMIN, ADMIN
 */
router.put(
  '/:id/tags',
  authorize(Role.SUPER_ADMIN, Role.ADMIN),
  validate(updateLeadTagsSchema),
  leadsController.updateTags,
);

/**
 * @route  DELETE /api/v1/leads/:id
 * @access SUPER_ADMIN, ADMIN
 */
router.delete(
  '/:id',
  authorize(Role.SUPER_ADMIN, Role.ADMIN),
  auditLog({ action: AuditAction.DELETE, resource: 'leads' }),
  leadsController.delete,
);

/**
 * @route  GET /api/v1/leads/:id/activities
 * @access All authenticated users
 */
router.get(
  '/:id/activities',
  validate(listActivitiesQuerySchema, 'query'),
  leadsController.getActivities,
);

/**
 * @route  POST /api/v1/leads/:id/activities
 * @access All authenticated users
 */
router.post(
  '/:id/activities',
  validate(createActivitySchema),
  auditLog({ action: AuditAction.CREATE, resource: 'lead_activities' }),
  leadsController.addActivity,
);

export { router as leadsRouter };
