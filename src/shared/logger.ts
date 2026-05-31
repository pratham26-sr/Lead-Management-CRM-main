import path from 'path';
import winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';

import { env } from '../config/app.config';

const { combine, timestamp, errors, json, colorize, printf, metadata } = winston.format;

// ─── Custom format for development console ────────────────────────────────────
const devConsoleFormat = printf(({ level, message, timestamp: ts, ...meta }) => {
  const metaStr = Object.keys(meta).length ? `\n${JSON.stringify(meta, null, 2)}` : '';
  return `${String(ts)} [${level}]: ${String(message)}${metaStr}`;
});

// ─── Transports ───────────────────────────────────────────────────────────────
const transports: winston.transport[] = [];

// Console transport
if (env.NODE_ENV !== 'test') {
  transports.push(
    new winston.transports.Console({
      format:
        env.NODE_ENV === 'development'
          ? combine(colorize({ all: true }), timestamp({ format: 'HH:mm:ss' }), devConsoleFormat)
          : combine(timestamp(), errors({ stack: true }), json()),
    }),
  );
}

// File transports (all environments except test)
if (env.NODE_ENV !== 'test') {
  // Error log — errors only
  transports.push(
    new DailyRotateFile({
      filename: path.join(env.LOG_DIR, 'error-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      level: 'error',
      maxFiles: '30d',
      maxSize: '20m',
      format: combine(timestamp(), errors({ stack: true }), json()),
    }),
  );

  // Combined log — all levels
  transports.push(
    new DailyRotateFile({
      filename: path.join(env.LOG_DIR, 'combined-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      maxFiles: '14d',
      maxSize: '50m',
      format: combine(timestamp(), errors({ stack: true }), metadata(), json()),
    }),
  );
}

// ─── Logger Instance ──────────────────────────────────────────────────────────
export const logger = winston.createLogger({
  level: env.LOG_LEVEL,
  defaultMeta: {
    service: env.APP_NAME,
    environment: env.NODE_ENV,
  },
  transports,
  exitOnError: false,
  silent: env.NODE_ENV === 'test',
});

/**
 * HTTP request logger using Morgan token format.
 * Returns a write stream for Morgan integration.
 */
export const morganStream = {
  write: (message: string): void => {
    logger.http(message.trim());
  },
};
