import { Router } from 'express';
import { authenticate } from '../../core/middleware/authenticate.middleware';
import { authorize } from '../../core/middleware/authorize.middleware';
import { Role } from '@prisma/client';
import { reportsController } from './reports.controller';

const router = Router();

// All reporting routes require authentication
router.use(authenticate);

// Dashboard KPIs — accessible to all authenticated roles
router.get('/dashboard-kpis', reportsController.getDashboardKPIs);

// Org-wide reports — restricted to ADMIN and SUPER_ADMIN
router.get(
  '/campaigns',
  authorize(Role.SUPER_ADMIN, Role.ADMIN),
  reportsController.getCampaignReport
);
router.get(
  '/sources',
  authorize(Role.SUPER_ADMIN, Role.ADMIN),
  reportsController.getSourceReport
);

// Stage report — accessible to all authenticated roles
router.get('/stages', reportsController.getStageReport);

// Follow-up report — accessible to all authenticated roles (service scopes by role)
router.get('/follow-ups', reportsController.getFollowUpReport);

// User-performance report — restricted to ADMIN and SUPER_ADMIN
router.get(
  '/users',
  authorize(Role.SUPER_ADMIN, Role.ADMIN),
  reportsController.getUserPerformanceReport
);

// Conversion report — accessible to all authenticated roles
router.get('/conversions', reportsController.getConversionReport);

// Daily activity report — accessible to all authenticated roles
router.get('/daily-activity', reportsController.getDailyActivityReport);

// Excel upload report — restricted to ADMIN and SUPER_ADMIN
router.get(
  '/excel-uploads',
  authorize(Role.SUPER_ADMIN, Role.ADMIN),
  reportsController.getExcelUploadReport
);

// Duplicate lead report — restricted to ADMIN and SUPER_ADMIN
router.get(
  '/duplicates',
  authorize(Role.SUPER_ADMIN, Role.ADMIN),
  reportsController.getDuplicateLeadReport
);

export { router as reportsRouter };
