import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

import { jwtConfig } from '../../config/jwt.config';
import { InvalidTokenError, UnauthorizedError } from '../errors/HttpErrors';
import { AuthenticatedUser } from '../types/express.d';

interface JwtPayload {
  sub: string;
  email: string;
  role: string;
  firstName: string;
  lastName: string;
  iat: number;
  exp: number;
}

/**
 * Authenticate middleware.
 * Verifies the JWT access token from Authorization header.
 * Attaches decoded user data to req.user.
 */
export const authenticate = (req: Request, _res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;

  let token: string;

  if (authHeader?.startsWith('Bearer ')) {
    token = authHeader.slice(7);
  } else if (req.query.token && typeof req.query.token === 'string') {
    // Support for SSE (EventSource) which cannot send headers
    token = req.query.token;
  } else {
    throw new UnauthorizedError('No token provided');
  }

  try {
    const decoded = jwt.verify(token, jwtConfig.accessSecret) as JwtPayload;

    req.user = {
      id: decoded.sub,
      email: decoded.email,
      role: decoded.role as AuthenticatedUser['role'],
      firstName: decoded.firstName,
      lastName: decoded.lastName,
    };

    next();
  } catch (error) {
    if (error instanceof jwt.TokenExpiredError) {
      throw new InvalidTokenError('Access token has expired');
    }
    if (error instanceof jwt.JsonWebTokenError) {
      throw new InvalidTokenError('Invalid access token');
    }
    throw new InvalidTokenError('Token verification failed');
  }
};
