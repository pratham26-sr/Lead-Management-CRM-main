import { Role } from '@prisma/client';

import { NotificationsService } from '../../../src/modules/notifications/notifications.service';
import { notificationsRepository } from '../../../src/modules/notifications/notifications.repository';
import { ForbiddenError, NotFoundError } from '../../../src/core/errors/HttpErrors';

jest.mock('../../../src/modules/notifications/notifications.repository');
jest.mock('../../../src/jobs/queue', () => ({
  enqueueLeadNotification: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('../../../src/shared/logger', () => ({
  logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));

const mockFindFirst = jest.fn();
jest.mock('../../../src/shared/prisma.client', () => ({
  prisma: {
    user: { findFirst: (...args: any[]) => mockFindFirst(...args) },
  },
}));

const mockNotificationsRepository = notificationsRepository as jest.Mocked<
  typeof notificationsRepository
>;

const mockNotification = {
  id: 'notification-uuid-1',
  userId: 'user-uuid-1',
  title: 'Test Notification',
  message: 'Description text',
  type: 'TEST_EVENT',
  isRead: false,
  linkType: 'LEAD',
  linkId: 'lead-uuid-1',
  createdAt: new Date(),
};

describe('NotificationsService', () => {
  let notificationsService: NotificationsService;

  beforeEach(() => {
    jest.clearAllMocks();
    notificationsService = new NotificationsService();
    mockFindFirst.mockReset();
  });

  describe('getUnreadCount()', () => {
    it('should return count successfully', async () => {
      mockNotificationsRepository.getUnreadCount.mockResolvedValue(5);
      const res = await notificationsService.getUnreadCount('user-uuid-1');
      expect(res.count).toBe(5);
    });
  });

  describe('markAsRead()', () => {
    it('should mark notification read successfully', async () => {
      mockNotificationsRepository.findById.mockResolvedValue(mockNotification);
      mockNotificationsRepository.markAsRead.mockResolvedValue({
        ...mockNotification,
        isRead: true,
      });

      const updated = await notificationsService.markAsRead('notification-uuid-1', 'user-uuid-1');
      expect(updated.isRead).toBe(true);
    });

    it('should throw ForbiddenError if not owned by user', async () => {
      mockNotificationsRepository.findById.mockResolvedValue(mockNotification);
      await expect(
        notificationsService.markAsRead('notification-uuid-1', 'other-user-uuid'),
      ).rejects.toThrow(ForbiddenError);
    });
  });
});
