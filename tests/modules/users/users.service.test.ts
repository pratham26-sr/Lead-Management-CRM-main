import { Role } from '@prisma/client';

import { UsersService } from '../../../src/modules/users/users.service';
import { usersRepository } from '../../../src/modules/users/users.repository';
import { ConflictError, ForbiddenError, NotFoundError } from '../../../src/core/errors/HttpErrors';

jest.mock('../../../src/modules/users/users.repository');
jest.mock('../../../src/shared/logger', () => ({
  logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));

const mockUsersRepository = usersRepository as jest.Mocked<typeof usersRepository>;

const mockUser = {
  id: 'user-id-1',
  email: 'user@example.com',
  firstName: 'Jane',
  lastName: 'Doe',
  role: Role.SALES_USER,
  isActive: true,
  isEmailVerified: true,
  avatarUrl: null,
  phone: null,
  lastLoginAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

describe('UsersService', () => {
  let usersService: UsersService;

  beforeEach(() => {
    jest.clearAllMocks();
    usersService = new UsersService();
  });

  // ─── getUserById ───────────────────────────────────────────────────────────
  describe('getUserById()', () => {
    it('should return user when found', async () => {
      mockUsersRepository.findById.mockResolvedValue(mockUser);
      const user = await usersService.getUserById('user-id-1');
      expect(user.id).toBe('user-id-1');
    });

    it('should throw NotFoundError when user does not exist', async () => {
      mockUsersRepository.findById.mockResolvedValue(null);
      await expect(usersService.getUserById('nonexistent')).rejects.toThrow(NotFoundError);
    });
  });

  // ─── createUser ───────────────────────────────────────────────────────────
  describe('createUser()', () => {
    const createInput = {
      email: 'new@example.com',
      password: 'NewUser@123',
      firstName: 'New',
      lastName: 'User',
      role: Role.SALES_USER,
    };

    it('should create a user successfully', async () => {
      mockUsersRepository.findByEmail.mockResolvedValue(null);
      mockUsersRepository.create.mockResolvedValue({ ...mockUser, email: createInput.email });

      const user = await usersService.createUser(createInput, Role.ADMIN);
      expect(user.email).toBe(createInput.email);
    });

    it('should throw ConflictError when email already exists', async () => {
      mockUsersRepository.findByEmail.mockResolvedValue(mockUser);
      await expect(usersService.createUser(createInput, Role.ADMIN)).rejects.toThrow(ConflictError);
    });

    it('should throw ForbiddenError when SALES_USER tries to create ADMIN', async () => {
      const adminInput = { ...createInput, role: Role.ADMIN };
      await expect(usersService.createUser(adminInput, Role.SALES_USER)).rejects.toThrow(
        ForbiddenError,
      );
    });

    it('should throw ForbiddenError when ADMIN tries to create SUPER_ADMIN', async () => {
      const superAdminInput = { ...createInput, role: Role.SUPER_ADMIN };
      await expect(usersService.createUser(superAdminInput, Role.ADMIN)).rejects.toThrow(
        ForbiddenError,
      );
    });
  });

  // ─── deleteUser ───────────────────────────────────────────────────────────
  describe('deleteUser()', () => {
    it('should soft delete a user successfully', async () => {
      mockUsersRepository.findById.mockResolvedValue({ ...mockUser, role: Role.SALES_USER });
      mockUsersRepository.softDelete.mockResolvedValue();

      await expect(
        usersService.deleteUser('user-id-1', 'admin-id', Role.SUPER_ADMIN),
      ).resolves.not.toThrow();
    });

    it('should throw ForbiddenError when user tries to delete themselves', async () => {
      await expect(
        usersService.deleteUser('admin-id', 'admin-id', Role.SUPER_ADMIN),
      ).rejects.toThrow(ForbiddenError);
    });

    it('should throw NotFoundError when user does not exist', async () => {
      mockUsersRepository.findById.mockResolvedValue(null);
      await expect(
        usersService.deleteUser('nonexistent', 'admin-id', Role.SUPER_ADMIN),
      ).rejects.toThrow(NotFoundError);
    });

    it('should throw ForbiddenError when ADMIN tries to delete SUPER_ADMIN', async () => {
      mockUsersRepository.findById.mockResolvedValue({ ...mockUser, role: Role.SUPER_ADMIN });
      await expect(
        usersService.deleteUser('user-id-1', 'admin-id', Role.ADMIN),
      ).rejects.toThrow(ForbiddenError);
    });
  });

  // ─── updateUserRole ───────────────────────────────────────────────────────
  describe('updateUserRole()', () => {
    it('should throw ForbiddenError when user tries to change own role', async () => {
      await expect(
        usersService.updateUserRole('actor-id', { role: Role.ADMIN }, 'actor-id'),
      ).rejects.toThrow(ForbiddenError);
    });

    it('should update role successfully', async () => {
      mockUsersRepository.findById.mockResolvedValue(mockUser);
      mockUsersRepository.updateRole.mockResolvedValue({ ...mockUser, role: Role.ADMIN });

      const user = await usersService.updateUserRole('user-id-1', { role: Role.ADMIN }, 'admin-id');
      expect(user.role).toBe(Role.ADMIN);
    });
  });
});
