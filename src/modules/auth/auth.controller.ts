import { Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';

import { jwtConfig } from '../../config/jwt.config';
import { asyncHandler } from '../../core/utils/asyncHandler';
import { sendSuccess, sendCreated, sendNoContent } from '../../core/utils/response';
import { authService } from './auth.service';

// Refresh token cookie configuration
const REFRESH_TOKEN_COOKIE = 'refresh_token';
const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'strict' as const,
  path: '/',
  maxAge: jwtConfig.refreshExpiresInMs,
};

export class AuthController {
  /**
   * POST /auth/register
   */
  register = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { user, tokens } = await authService.register(req.body);

    this.setRefreshTokenCookie(res, tokens.refreshToken);

    sendCreated(res, { user, accessToken: tokens.accessToken }, 'Registration successful');
  });

  /**
   * POST /auth/login
   */
  login = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const { user, tokens } = await authService.login(req.body, req);

    this.setRefreshTokenCookie(res, tokens.refreshToken);

    sendSuccess(res, { user, accessToken: tokens.accessToken }, 'Login successful');
  });

  /**
   * POST /auth/refresh
   */
  refresh = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const refreshToken = req.cookies[REFRESH_TOKEN_COOKIE] as string | undefined;

    if (!refreshToken) {
      res.status(StatusCodes.UNAUTHORIZED).json({
        success: false,
        message: 'Refresh token not found',
        code: 'MISSING_REFRESH_TOKEN',
      });
      return;
    }

    const { user, tokens } = await authService.refresh(refreshToken, req);

    // Rotate the cookie with new refresh token
    this.setRefreshTokenCookie(res, tokens.refreshToken);

    sendSuccess(res, { user, accessToken: tokens.accessToken }, 'Token refreshed');
  });

  /**
   * POST /auth/logout
   */
  logout = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const refreshToken = req.cookies[REFRESH_TOKEN_COOKIE] as string | undefined;

    if (refreshToken) {
      await authService.logout(refreshToken);
    }

    // Clear the cookie
    res.clearCookie(REFRESH_TOKEN_COOKIE, { ...cookieOptions, maxAge: 0 });

    sendNoContent(res);
  });

  /**
   * GET /auth/me
   */
  getMe = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const user = await authService.getMe(req.user!.id);
    sendSuccess(res, user, 'User profile retrieved');
  });

  /**
   * PATCH /auth/change-password
   */
  changePassword = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    await authService.changePassword(req.user!.id, req.body);

    // Clear refresh token cookie after password change
    res.clearCookie(REFRESH_TOKEN_COOKIE, { ...cookieOptions, maxAge: 0 });

    sendNoContent(res);
  });

  private setRefreshTokenCookie(res: Response, token: string): void {
    res.cookie(REFRESH_TOKEN_COOKIE, token, cookieOptions);
  }
}

export const authController = new AuthController();
