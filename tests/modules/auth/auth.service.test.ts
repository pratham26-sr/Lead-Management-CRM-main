import { Role } from '@prisma/client';

import { AuthService } from '../../../src/modules/auth/auth.service';
import { authRepository } from '../../../src/modules/auth/auth.repository';
import { ConflictError, UnauthorizedError } from '../../../src/core/errors/HttpErrors';
import { hashPassword } from '../../../src/core/utils/hash';

// Mock the repository and dependencies
jest.mock('../../../src/modules/auth/auth.repository');
jest.mock('../../../src/shared/logger', () => ({
  logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn(), debug: jest.fn() },
}));
jest.mock('../../../src/shared/prisma.client', () => ({ prisma: {} }));

const mockAuthRepository = authRepository as jest.Mocked<typeof authRepository>;

describe('AuthService', () => {
  let authService: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    authService = new AuthService();
  });

  // ─── Register ──────────────────────────────────────────────────────────────
  describe('register()', () => {
    const registerInput = {
      email: 'test@example.com',
      password: 'Test@123',
      firstName: 'John',
      lastName: 'Doe',
    };

    it('should register a new user successfully', async () => {
      mockAuthRepository.findUserByEmail.mockResolvedValue(null);
      mockAuthRepository.createUser.mockResolvedValue({
        id: 'user-uuid-1',
        email: registerInput.email,
        passwordHash: 'hashed',
        firstName: registerInput.firstName,
        lastName: registerInput.lastName,
        role: Role.SALES_USER,
        isActive: true,
        isEmailVerified: false,
        avatarUrl: null,
        phone: null,
        lastLoginAt: null,
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      mockAuthRepository.createRefreshToken.mockResolvedValue({} as never);

      const result = await authService.register(registerInput);

      expect(result.user.email).toBe(registerInput.email);
      expect(result.tokens.accessToken).toBeDefined();
      expect(result.tokens.refreshToken).toBeDefined();
      expect(mockAuthRepository.createUser).toHaveBeenCalledTimes(1);
    });

    it('should throw ConflictError when email already exists', async () => {
      mockAuthRepository.findUserByEmail.mockResolvedValue({
        id: 'existing-id',
        email: registerInput.email,
      } as never);

      await expect(authService.register(registerInput)).rejects.toThrow(ConflictError);
    });
  });

  // ─── Login ────────────────────────────────────────────────────────────────
  describe('login()', () => {
    const loginInput = { email: 'test@example.com', password: 'Test@123' };

    it('should login successfully with correct credentials', async () => {
      const passwordHash = await hashPassword('Test@123');
      mockAuthRepository.findUserByEmail.mockResolvedValue({
        id: 'user-uuid-1',
        email: loginInput.email,
        passwordHash,
        firstName: 'John',
        lastName: 'Doe',
        role: Role.SALES_USER,
        isActive: true,
        isEmailVerified: true,
        avatarUrl: null,
        phone: null,
        lastLoginAt: null,
        deletedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      mockAuthRepository.createRefreshToken.mockResolvedValue({} as never);
      mockAuthRepository.updateLastLogin.mockResolvedValue();

      const req = { headers: {}, socket: { remoteAddress: '127.0.0.1' } } as never;
      const result = await authService.login(loginInput, req);

      expect(result.user.email).toBe(loginInput.email);
      expect(result.tokens.accessToken).toBeDefined();
    });

    it('should throw UnauthorizedError with wrong password', async () => {
      mockAuthRepository.findUserByEmail.mockResolvedValue({
        id: 'user-uuid-1',
        passwordHash: await hashPassword('CorrectPassword@123'),
        isActive: true,
      } as never);

      const req = { headers: {}, socket: {} } as never;
      await expect(authService.login(loginInput, req)).rejects.toThrow(UnauthorizedError);
    });

    it('should throw UnauthorizedError when user does not exist', async () => {
      mockAuthRepository.findUserByEmail.mockResolvedValue(null);

      const req = { headers: {}, socket: {} } as never;
      await expect(authService.login(loginInput, req)).rejects.toThrow(UnauthorizedError);
    });

    it('should throw UnauthorizedError when user is inactive', async () => {
      const passwordHash = await hashPassword('Test@123');
      mockAuthRepository.findUserByEmail.mockResolvedValue({
        id: 'user-uuid-1',
        passwordHash,
        isActive: false,
      } as never);

      const req = { headers: {}, socket: {} } as never;
      await expect(authService.login(loginInput, req)).rejects.toThrow(UnauthorizedError);
    });
  });

  // ─── Logout ───────────────────────────────────────────────────────────────
  describe('logout()', () => {
    it('should revoke the refresh token', async () => {
      mockAuthRepository.revokeRefreshToken.mockResolvedValue();

      await authService.logout('some-refresh-token');

      expect(mockAuthRepository.revokeRefreshToken).toHaveBeenCalledTimes(1);
    });

    it('should handle missing refresh token gracefully', async () => {
      await expect(authService.logout('')).resolves.not.toThrow();
    });
  });
});
