import { Role, ActivityType } from '@prisma/client';

import { FollowUpsService } from '../../../src/modules/follow-ups/follow-ups.service';
import { followUpsRepository } from '../../../src/modules/follow-ups/follow-ups.repository';
import { leadActivitiesRepository } from '../../../src/modules/lead-activities/lead-activities.repository';
import { notificationsService } from '../../../src/modules/notifications/notifications.service';
import { ForbiddenError, NotFoundError, BadRequestError } from '../../../src/core/errors/HttpErrors';

jest.mock('../../../src/modules/follow-ups/follow-ups.repository');
jest.mock('../../../src/modules/lead-activities/lead-activities.repository');
jest.mock('../../../src/modules/notifications/notifications.service');
jest.mock('../../../src/shared/logger', () => ({
  logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));

const mockPrismaFindFirst = jest.fn();
jest.mock('../../../src/shared/prisma.client', () => ({
  prisma: {
    lead: { findFirst: (...args: any[]) => mockPrismaFindFirst(...args) },
    user: { findFirst: (...args: any[]) => mockPrismaFindFirst(...args) },
  },
}));

const mockFollowUpsRepository = followUpsRepository as jest.Mocked<typeof followUpsRepository>;
const mockActivitiesRepository = leadActivitiesRepository as jest.Mocked<typeof leadActivitiesRepository>;
const mockNotificationsService = notificationsService as jest.Mocked<typeof notificationsService>;

const mockFollowUp = {
  id: 'follow-up-uuid-1',
  leadId: 'lead-uuid-1',
  assignedUserId: 'user-uuid-1',
  followUpDate: new Date(Date.now() + 24 * 3600 * 1000), // tomorrow
  notes: 'First contact attempt',
  status: 'PENDING',
  createdAt: new Date(),
  updatedAt: new Date(),
  lead: { id: 'lead-uuid-1', leadName: 'John Smith', companyName: 'Corp A', mobileNumber: '+123' },
  assignedUser: { id: 'user-uuid-1', firstName: 'John', lastName: 'Doe', email: 'john@doe.com' },
};

describe('FollowUpsService', () => {
  let followUpsService: FollowUpsService;

  beforeEach(() => {
    jest.clearAllMocks();
    followUpsService = new FollowUpsService();
    mockPrismaFindFirst.mockReset();
  });

  describe('getFollowUpById()', () => {
    it('should return follow-up for ADMIN', async () => {
      mockFollowUpsRepository.findById.mockResolvedValue(mockFollowUp);
      const followUp = await followUpsService.getFollowUpById('follow-up-uuid-1', 'admin-id', Role.ADMIN);
      expect(followUp.id).toBe('follow-up-uuid-1');
    });

    it('should throw ForbiddenError when SALES_USER accesses another user\'s follow-up', async () => {
      mockFollowUpsRepository.findById.mockResolvedValue(mockFollowUp);
      await expect(
        followUpsService.getFollowUpById('follow-up-uuid-1', 'other-user-id', Role.SALES_USER),
      ).rejects.toThrow(ForbiddenError);
    });
  });

  describe('createFollowUp()', () => {
    const createInput = {
      leadId: 'lead-uuid-1',
      assignedUserId: 'user-uuid-1',
      followUpDate: new Date(Date.now() + 24 * 3600 * 1000).toISOString(), // tomorrow
      notes: 'Please call client',
    };

    it('should create follow-up successfully for ADMIN', async () => {
      // 1. Mock lead.findFirst
      mockPrismaFindFirst.mockResolvedValueOnce({ id: 'lead-uuid-1', leadName: 'John Smith', assignedToId: 'user-uuid-1' });
      // 2. Mock user.findFirst
      mockPrismaFindFirst.mockResolvedValueOnce({ id: 'user-uuid-1', deletedAt: null, isActive: true, firstName: 'John', lastName: 'Doe' });

      mockFollowUpsRepository.create.mockResolvedValue(mockFollowUp);
      mockActivitiesRepository.create.mockResolvedValue({} as any);
      mockNotificationsService.notifyFollowUpCreated.mockResolvedValue(undefined);

      const followUp = await followUpsService.createFollowUp(createInput, 'admin-id', Role.ADMIN);
      expect(followUp.id).toBe('follow-up-uuid-1');
      expect(mockFollowUpsRepository.create).toHaveBeenCalledTimes(1);
    });

    it('should throw BadRequestError on past follow-up dates', async () => {
      mockPrismaFindFirst.mockResolvedValueOnce({ id: 'lead-uuid-1', leadName: 'John Smith', assignedToId: 'user-uuid-1' });

      const pastInput = { ...createInput, followUpDate: new Date(Date.now() - 3600 * 1000).toISOString() };
      await expect(
        followUpsService.createFollowUp(pastInput, 'admin-id', Role.ADMIN),
      ).rejects.toThrow(BadRequestError);
    });
  });
});
