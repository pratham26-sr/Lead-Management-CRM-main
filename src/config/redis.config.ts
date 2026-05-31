import { env } from './app.config';

export const redisConfig = {
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
  password: env.REDIS_PASSWORD || undefined,
  db: env.REDIS_DB,
  // BullMQ connection options
  maxRetriesPerRequest: null, // Required by BullMQ
  enableReadyCheck: false,
} as const;

export type RedisConfig = typeof redisConfig;
