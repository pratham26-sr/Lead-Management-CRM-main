import { Router } from 'express';
import { campaignsController } from './campaigns.controller';
import { Role, AuditAction } from '@prisma/client';
import { authenticate } from '../../core/middleware/authenticate.middleware';
import { authorize } from '../../core/middleware/authorize.middleware';
import { auditLog } from '../../core/middleware/auditLogger.middleware';

const router = Router();

router.use(authenticate);

// Protected routes - Admins and Super Admins can manage campaigns
// Sales users can only view them (e.g. for selection dropdowns)

router.get('/', campaignsController.getCampaigns);
router.get('/:id', campaignsController.getCampaignById);
router.get('/:id/stats', campaignsController.getCampaignStats);

// Write operations restricted
router.post(
  '/',
  authorize(Role.ADMIN, Role.SUPER_ADMIN),
  auditLog({ action: AuditAction.CREATE, resource: 'campaigns' }),
  campaignsController.createCampaign,
);
router.patch(
  '/:id',
  authorize(Role.ADMIN, Role.SUPER_ADMIN),
  auditLog({ action: AuditAction.UPDATE, resource: 'campaigns' }),
  campaignsController.updateCampaign,
);
router.patch(
  '/:id/status',
  authorize(Role.ADMIN, Role.SUPER_ADMIN),
  auditLog({ action: AuditAction.UPDATE, resource: 'campaigns' }),
  campaignsController.updateCampaignStatus,
);
router.delete(
  '/:id',
  authorize(Role.ADMIN, Role.SUPER_ADMIN),
  auditLog({ action: AuditAction.DELETE, resource: 'campaigns' }),
  campaignsController.deleteCampaign,
);

export default router;
