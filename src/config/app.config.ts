import { cleanEnv, str, port, num } from 'envalid';

/**
 * Validates and exports all environment variables.
 * The application will throw on startup if any required variable is missing or invalid.
 */
export const env = cleanEnv(process.env, {
  // ─── App ──────────────────────────────────────────────────────────────────
  NODE_ENV: str({ choices: ['development', 'test', 'production'], default: 'development' }),
  PORT: port({ default: 3000 }),
  API_VERSION: str({ default: 'v1' }),
  APP_NAME: str({ default: 'AI-Powered CRM' }),
  CLIENT_URL: str({ default: 'http://localhost:5173' }),

  // ─── Database ─────────────────────────────────────────────────────────────
  DATABASE_URL: str(),

  // ─── JWT ──────────────────────────────────────────────────────────────────
  JWT_ACCESS_SECRET: str(),
  JWT_REFRESH_SECRET: str(),
  JWT_ACCESS_EXPIRES_IN: str({ default: '15m' }),
  JWT_REFRESH_EXPIRES_IN: str({ default: '7d' }),

  // ─── Redis ────────────────────────────────────────────────────────────────
  REDIS_HOST: str({ default: 'localhost' }),
  REDIS_PORT: port({ default: 6379 }),
  REDIS_PASSWORD: str({ default: '' }),
  REDIS_DB: num({ default: 0 }),

  // ─── Rate Limiting ────────────────────────────────────────────────────────
  RATE_LIMIT_WINDOW_MS: num({ default: 15000 }), // 15 seconds for dev convenience
  RATE_LIMIT_MAX: num({ default: 100 }),
  AUTH_RATE_LIMIT_MAX: num({ default: 5 }),

  // ─── CORS ─────────────────────────────────────────────────────────────────
  ALLOWED_ORIGINS: str({ default: 'http://localhost:5173,http://localhost:3000' }),

  // ─── Cookie ───────────────────────────────────────────────────────────────
  COOKIE_SECRET: str({ default: 'cookie-secret-change-in-production' }),

  // ─── Storage ──────────────────────────────────────────────────────────────
  STORAGE_PROVIDER: str({ choices: ['local', 's3'], default: 'local' }),
  STORAGE_LOCAL_BASE_PATH: str({ default: './uploads' }),
  AWS_REGION: str({ default: 'us-east-1' }),
  AWS_ACCESS_KEY_ID: str({ default: '' }),
  AWS_SECRET_ACCESS_KEY: str({ default: '' }),
  AWS_S3_BUCKET: str({ default: 'crm-uploads' }),

  // ─── Logging ──────────────────────────────────────────────────────────────
  LOG_LEVEL: str({ choices: ['error', 'warn', 'info', 'http', 'debug'], default: 'debug' }),
  LOG_DIR: str({ default: './logs' }),

  // ─── BullMQ ───────────────────────────────────────────────────────────────
  BULL_BOARD_PATH: str({ default: '/admin/queues' }),

  // ─── Email ────────────────────────────────────────────────────────────────
  SMTP_HOST: str({ default: '' }),
  SMTP_PORT: num({ default: 587 }),
  SMTP_USER: str({ default: '' }),
  SMTP_PASS: str({ default: '' }),
  SMTP_FROM: str({ default: 'noreply@crm.local' }),
});

if (env.COOKIE_SECRET === 'cookie-secret-change-in-production') {
  console.warn('[SECURITY] COOKIE_SECRET is using the default value. Set it in .env for production.')
}

export type AppEnv = typeof env;
