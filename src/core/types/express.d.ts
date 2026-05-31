import { Role } from '@prisma/client';
import { Request } from 'express';

/**
 * Augments Express's Request type to include authenticated user data.
 */
declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
      requestId?: string;
    }
  }
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: Role;
  firstName: string;
  lastName: string;
}

// Re-export for convenience
export type { Request };
