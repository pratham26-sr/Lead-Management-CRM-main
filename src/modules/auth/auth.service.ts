import { User } from '@prisma/client';
import jwt from 'jsonwebtoken';
import { Request } from 'express';

import { jwtConfig } from '../../config/jwt.config';
import { ConflictError, UnauthorizedError, NotFoundError } from '../../core/errors/HttpErrors';
import { comparePassword, hashPassword, generateSecureToken as _generateSecureToken, hashToken } from '../../core/utils/hash';
import { omit } from '../../core/utils/pick';
import { logger } from '../../shared/logger';
import { authRepository } from './auth.repository';
import { RegisterInput, LoginInput, ChangePasswordInput } from './auth.schema';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface AuthenticatedUserDto {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  isActive: boolean;
  isEmailVerified: boolean;
  avatarUrl: string | null;
  lastLoginAt: Date | null;
  createdAt: Date;
}

export class AuthService {
  /**
   * Register a new user.
   */
  async register(input: RegisterInput): Promise<{ user: AuthenticatedUserDto; tokens: TokenPair }> {
    // Check for existing user
    const existing = await authRepository.findUserByEmail(input.email);
    if (existing) {
      throw new ConflictError('An account with this email already exists');
    }

    const passwordHash = await hashPassword(input.password);
    const user = await authRepository.createUser({ ...input, passwordHash });

    const tokens = this.generateTokenPair(user);
    await this.persistRefreshToken(user.id, tokens.refreshToken);

    logger.info(`User registered: ${user.email}`, { userId: user.id, role: user.role });

    return {
      user: this.toUserDto(user),
      tokens,
    };
  }

  /**
   * Login with email and password.
   */
  async login(
    input: LoginInput,
    req: Request,
  ): Promise<{ user: AuthenticatedUserDto; tokens: TokenPair }> {
    const user = await authRepository.findUserByEmail(input.email);

    // Use constant-time comparison by always running bcrypt
    const passwordMatch =
      user !== null ? await comparePassword(input.password, user.passwordHash) : false;

    if (!user || !passwordMatch) {
      throw new UnauthorizedError('Invalid email or password');
    }

    if (!user.isActive) {
      throw new UnauthorizedError('Your account has been deactivated. Contact support.');
    }

    const tokens = this.generateTokenPair(user);
    await authRepository.createRefreshToken({
      userId: user.id,
      tokenHash: hashToken(tokens.refreshToken),
      expiresAt: new Date(Date.now() + jwtConfig.refreshExpiresInMs),
      userAgent: req.headers['user-agent'],
      ipAddress: req.socket.remoteAddress,
    });

    await authRepository.updateLastLogin(user.id);

    logger.info(`User logged in: ${user.email}`, { userId: user.id });

    return {
      user: this.toUserDto(user),
      tokens,
    };
  }

  /**
   * Refresh access token using a refresh token.
   * Implements token rotation — old refresh token is revoked, new pair issued.
   */
  async refresh(
    refreshToken: string,
    req: Request,
  ): Promise<{ user: AuthenticatedUserDto; tokens: TokenPair }> {
    // Verify JWT signature first
    let payload: { sub: string } & Record<string, unknown>;
    try {
      payload = jwt.verify(refreshToken, jwtConfig.refreshSecret) as typeof payload;
    } catch {
      throw new UnauthorizedError('Invalid refresh token');
    }

    // Look up in DB
    const tokenHash = hashToken(refreshToken);
    const storedToken = await authRepository.findRefreshToken(tokenHash);

    if (!storedToken) {
      // Possible token reuse attack — revoke all tokens for this user
      await authRepository.revokeAllUserRefreshTokens(payload.sub);
      logger.warn('Refresh token reuse detected — revoking all tokens', { userId: payload.sub });
      throw new UnauthorizedError('Refresh token is invalid or has been revoked');
    }

    // Revoke the used token
    await authRepository.revokeRefreshToken(tokenHash);

    const user = await authRepository.findUserById(storedToken.userId);
    if (!user || !user.isActive) {
      throw new UnauthorizedError('User not found or deactivated');
    }

    // Issue new token pair
    const tokens = this.generateTokenPair(user);
    await authRepository.createRefreshToken({
      userId: user.id,
      tokenHash: hashToken(tokens.refreshToken),
      expiresAt: new Date(Date.now() + jwtConfig.refreshExpiresInMs),
      userAgent: req.headers['user-agent'],
      ipAddress: req.socket.remoteAddress,
    });

    return { user: this.toUserDto(user), tokens };
  }

  /**
   * Logout — revoke the current refresh token.
   */
  async logout(refreshToken: string): Promise<void> {
    if (!refreshToken) return;
    const tokenHash = hashToken(refreshToken);
    await authRepository.revokeRefreshToken(tokenHash);
  }

  /**
   * Get current authenticated user.
   */
  async getMe(userId: string): Promise<AuthenticatedUserDto> {
    const user = await authRepository.findUserById(userId);
    if (!user) throw new NotFoundError('User');
    return this.toUserDto(user);
  }

  /**
   * Change user password (requires current password).
   */
  async changePassword(userId: string, input: ChangePasswordInput): Promise<void> {
    const user = await authRepository.findUserById(userId);
    if (!user) throw new NotFoundError('User');

    const isMatch = await comparePassword(input.currentPassword, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedError('Current password is incorrect');
    }

    const newHash = await hashPassword(input.newPassword);
    await authRepository.updatePassword(userId, newHash);

    // Revoke all refresh tokens on password change
    await authRepository.revokeAllUserRefreshTokens(userId);

    logger.info(`Password changed for user: ${user.email}`, { userId });
  }

  // ─── Private Helpers ────────────────────────────────────────────────────────

  private generateTokenPair(user: User): TokenPair {
    const accessToken = jwt.sign(
      {
        sub: user.id,
        email: user.email,
        role: user.role,
        firstName: user.firstName,
        lastName: user.lastName,
      },
      jwtConfig.accessSecret,
      { expiresIn: jwtConfig.accessExpiresIn as jwt.SignOptions['expiresIn'] },
    );

    const refreshToken = jwt.sign(
      { sub: user.id },
      jwtConfig.refreshSecret,
      { expiresIn: jwtConfig.refreshExpiresIn as jwt.SignOptions['expiresIn'] },
    );

    return { accessToken, refreshToken };
  }

  private async persistRefreshToken(
    userId: string,
    refreshToken: string,
  ): Promise<void> {
    await authRepository.createRefreshToken({
      userId,
      tokenHash: hashToken(refreshToken),
      expiresAt: new Date(Date.now() + jwtConfig.refreshExpiresInMs),
    });
  }

  private toUserDto(user: User): AuthenticatedUserDto {
    return omit(user, ['passwordHash', 'deletedAt']) as unknown as AuthenticatedUserDto;
  }
}

export const authService = new AuthService();
