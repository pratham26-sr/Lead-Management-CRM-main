import Redis from 'ioredis';

import { redisConfig } from '../config/redis.config';
import { logger } from './logger';

// Singleton Redis client
let redisClient: Redis | null = null;

export function getRedisClient(): Redis {
  if (!redisClient) {
    redisClient = new Redis({
      host: redisConfig.host,
      port: redisConfig.port,
      password: redisConfig.password,
      db: redisConfig.db,
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
      lazyConnect: true,
      retryStrategy: (times) => {
        const delay = Math.min(times * 100, 3000);
        logger.warn(`Redis retry attempt ${times}, waiting ${delay}ms`);
        return delay;
      },
    });

    redisClient.on('connect', () => logger.info('Redis connected'));
    redisClient.on('ready', () => logger.info('Redis ready'));
    redisClient.on('error', (err) => logger.error('Redis error', { error: err.message }));
    redisClient.on('close', () => logger.warn('Redis connection closed'));
    redisClient.on('reconnecting', () => logger.info('Redis reconnecting...'));
  }

  return redisClient;
}

export async function connectRedis(): Promise<void> {
  const client = getRedisClient();
  await client.connect();
}

export async function disconnectRedis(): Promise<void> {
  if (redisClient) {
    await redisClient.quit();
    redisClient = null;
    logger.info('Redis disconnected');
  }
  if (redisSubscriberClient) {
    await redisSubscriberClient.quit();
    redisSubscriberClient = null;
    logger.info('Redis subscriber disconnected');
  }
}

// Singleton Redis subscriber client
let redisSubscriberClient: Redis | null = null;

export function getRedisSubscriberClient(): Redis {
  if (!redisSubscriberClient) {
    redisSubscriberClient = new Redis({
      host: redisConfig.host,
      port: redisConfig.port,
      password: redisConfig.password,
      db: redisConfig.db,
      maxRetriesPerRequest: null,
      enableReadyCheck: false,
      lazyConnect: false, // We want it to connect immediately for Pub/Sub
      retryStrategy: (times) => {
        const delay = Math.min(times * 100, 3000);
        logger.warn(`Redis subscriber retry attempt ${times}, waiting ${delay}ms`);
        return delay;
      },
    });

    redisSubscriberClient.on('connect', () => logger.info('Redis subscriber connected'));
    redisSubscriberClient.on('ready', () => logger.info('Redis subscriber ready'));
    redisSubscriberClient.on('error', (err) => logger.error('Redis subscriber error', { error: err.message }));
    redisSubscriberClient.on('close', () => logger.warn('Redis subscriber connection closed'));
    redisSubscriberClient.on('reconnecting', () => logger.info('Redis subscriber reconnecting...'));
  }

  return redisSubscriberClient;
}

// Connection options for BullMQ (separate from query connection)
export const bullMQConnection = {
  host: redisConfig.host,
  port: redisConfig.port,
  password: redisConfig.password || undefined,
  db: redisConfig.db,
  maxRetriesPerRequest: null as null,
  enableReadyCheck: false,
};
