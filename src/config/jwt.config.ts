import { env } from './app.config';

export const jwtConfig = {
  accessSecret: env.JWT_ACCESS_SECRET,
  refreshSecret: env.JWT_REFRESH_SECRET,
  accessExpiresIn: env.JWT_ACCESS_EXPIRES_IN,
  refreshExpiresIn: env.JWT_REFRESH_EXPIRES_IN,
  // Convert "7d" → milliseconds for cookie maxAge
  refreshExpiresInMs: parseExpiresIn(env.JWT_REFRESH_EXPIRES_IN),
} as const;

/**
 * Converts a JWT expiry string like "15m", "7d", "1h" to milliseconds.
 */
function parseExpiresIn(value: string): number {
  const unit = value.slice(-1);
  const amount = parseInt(value.slice(0, -1), 10);

  switch (unit) {
    case 's':
      return amount * 1000;
    case 'm':
      return amount * 60 * 1000;
    case 'h':
      return amount * 60 * 60 * 1000;
    case 'd':
      return amount * 24 * 60 * 60 * 1000;
    default:
      return 7 * 24 * 60 * 60 * 1000; // 7 days fallback
  }
}

export type JwtConfig = typeof jwtConfig;
