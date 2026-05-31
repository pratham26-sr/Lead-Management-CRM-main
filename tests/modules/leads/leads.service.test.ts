import { Role, QualificationStatus, AICallStatus } from '@prisma/client';

import { LeadsService } from '../../../src/modules/leads/leads.service';
import { leadsRepository, LeadDto } from '../../../src/modules/leads/leads.repository';
import { leadActivitiesRepository } from '../../../src/modules/lead-activities/lead-activities.repository';
import { ForbiddenError, NotFoundError } from '../../../src/core/errors/HttpErrors';
import { CreateLeadInput } from '../../../src/modules/leads/leads.schema';

jest.mock('../../../src/modules/leads/leads.repository');
jest.mock('../../../src/modules/lead-activities/lead-activities.repository');
jest.mock('../../../src/shared/logger', () => ({
  logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));
jest.mock('../../../src/shared/prisma.client', () => ({
  prisma: {
    user: { findFirst: jest.fn() },
    campaign: { findUnique: jest.fn() },
    leadSource: { findFirst: jest.fn() },
    leadStage: { findFirst: jest.fn() },
  },
}));

const mockLeadsRepository = leadsRepository as jest.Mocked<typeof leadsRepository>;
const mockActivitiesRepository = leadActivitiesRepository as jest.Mocked<
  typeof leadActivitiesRepository
>;

const mockLead: LeadDto = {
  id: 'lead-uuid-1',
  title: 'Test Lead',
  leadName: 'Contact Person',
  companyName: 'Test Corp',
  mobileNumber: '+1234567890',
  alternateMobileNumber: null,
  email: 'contact@test.com',
  city: null,
  state: null,
  country: null,
  businessType: null,
  requirementType: null,
  currentProcess: null,
  budget: null,
  timeline: null,
  expectedCloseDate: null,
  remarks: null,
  description: null,
  qualificationStatus: QualificationStatus.QUALIFIED,
  aiCallStatus: AICallStatus.COMPLETED,
  priority: 'MEDIUM',
  createdAt: new Date(),
  updatedAt: new Date(),
  assignedTo: { id: 'user-id-1', firstName: 'John', lastName: 'Doe', email: 'john@test.com', avatarUrl: null },
  createdBy: { id: 'admin-id', firstName: 'Admin', lastName: 'User', email: 'admin@test.com' },
  campaign: null,
  leadSource: null,
  leadStage: null,
  tags: [],
  _count: { activities: 0, documents: 0 },
};

describe('LeadsService', () => {
  let leadsService: LeadsService;

  beforeEach(() => {
    jest.clearAllMocks();
    leadsService = new LeadsService();
  });

  // ─── getLeadById ──────────────────────────────────────────────────────────
  describe('getLeadById()', () => {
    it('should return lead for ADMIN user', async () => {
      mockLeadsRepository.findById.mockResolvedValue(mockLead);
      const lead = await leadsService.getLeadById('lead-uuid-1', 'admin-id', Role.ADMIN);
      expect(lead.id).toBe('lead-uuid-1');
    });

    it('should throw NotFoundError when lead does not exist', async () => {
      mockLeadsRepository.findById.mockResolvedValue(null);
      await expect(
        leadsService.getLeadById('nonexistent', 'admin-id', Role.ADMIN),
      ).rejects.toThrow(NotFoundError);
    });

    it('should throw ForbiddenError when SALES_USER accesses unassigned lead', async () => {
      mockLeadsRepository.findById.mockResolvedValue({
        ...mockLead,
        assignedTo: { id: 'other-user', firstName: 'Other', lastName: 'User', email: 'other@test.com', avatarUrl: null },
      });

      await expect(
        leadsService.getLeadById('lead-uuid-1', 'user-id-1', Role.SALES_USER),
      ).rejects.toThrow(ForbiddenError);
    });

    it('should allow SALES_USER to access their assigned lead', async () => {
      mockLeadsRepository.findById.mockResolvedValue(mockLead);
      const lead = await leadsService.getLeadById('lead-uuid-1', 'user-id-1', Role.SALES_USER);
      expect(lead.id).toBe('lead-uuid-1');
    });
  });

  // ─── createLead ───────────────────────────────────────────────────────────
  describe('createLead()', () => {
    const createInput: CreateLeadInput = {
      title: 'New Lead',
      leadName: 'John Smith',
      mobileNumber: '+1234567890',
      qualificationStatus: QualificationStatus.QUALIFIED,
      aiCallStatus: AICallStatus.COMPLETED,
      priority: 'MEDIUM',
      tags: [],
    };

    it('should create a lead and add a system activity', async () => {
      mockLeadsRepository.create.mockResolvedValue(mockLead);
      mockLeadsRepository.findByMobile.mockResolvedValue(null);
      mockActivitiesRepository.create.mockResolvedValue({} as never);

      const { lead, warning } = await leadsService.createLead(createInput, 'admin-id');
      expect(lead.id).toBe('lead-uuid-1');
      expect(warning).toBeNull();
      expect(mockActivitiesRepository.create).toHaveBeenCalledTimes(1);
    });
  });

  // ─── deleteLead ───────────────────────────────────────────────────────────
  describe('deleteLead()', () => {
    it('should soft delete lead for ADMIN', async () => {
      mockLeadsRepository.findById.mockResolvedValue(mockLead);
      mockLeadsRepository.softDelete.mockResolvedValue();

      await expect(
        leadsService.deleteLead('lead-uuid-1', 'admin-id', Role.ADMIN),
      ).resolves.not.toThrow();
    });

    it('should throw ForbiddenError when SALES_USER tries to delete', async () => {
      await expect(
        leadsService.deleteLead('lead-uuid-1', 'user-id-1', Role.SALES_USER),
      ).rejects.toThrow(ForbiddenError);
    });
  });
});
