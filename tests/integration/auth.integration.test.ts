/**
 * Auth Integration Tests
 * ─────────────────────
 * These tests require a running PostgreSQL instance (or use jest-environment-node with an in-memory mock).
 * For CI, use a real test database (separate from development DB).
 *
 * Run with: npm test (picks up TEST_DATABASE_URL from environment)
 *
 * Note: These are scaffolded integration tests. To run them against a real DB,
 * ensure TEST_DATABASE_URL is set and the DB is migrated.
 */
import request from 'supertest';
import { Express } from 'express';

// Mock DB and Redis for scaffolding — remove mocks for true integration tests
jest.mock('../../src/shared/prisma.client', () => ({
  prisma: {
    user: {
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    refreshToken: {
      create: jest.fn(),
      findFirst: jest.fn(),
      updateMany: jest.fn(),
    },
    auditLog: {
      create: jest.fn(),
    },
    $on: jest.fn(),
    $connect: jest.fn(),
    $disconnect: jest.fn(),
  },
  disconnectPrisma: jest.fn(),
}));

jest.mock('../../src/shared/redis.client', () => ({
  getRedisClient: jest.fn(),
  getRedisSubscriberClient: jest.fn(() => ({
    psubscribe: jest.fn(),
    on: jest.fn(),
  })),
  connectRedis: jest.fn(),
  disconnectRedis: jest.fn(),
  bullMQConnection: {},
}));

jest.mock('../../src/jobs/queue', () => ({
  leadAssignmentQueue: { on: jest.fn() },
  leadNotificationQueue: { on: jest.fn() },
  cleanupQueue: { on: jest.fn() },
  scheduleRecurringJobs: jest.fn(),
}));

jest.mock('../../src/jobs/workers/lead.worker', () => ({
  startWorkers: jest.fn().mockReturnValue([]),
  stopWorkers: jest.fn(),
}));

// Use path relative to project root — tsconfig.test.json sets rootDir to '.'
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { createApp } = require('../../src/app') as { createApp: () => Express };

describe('Auth Integration Tests', () => {
  let app: Express;

  beforeAll(() => {
    app = createApp();
  });

  // ─── Health Check ──────────────────────────────────────────────────────────
  describe('GET /health', () => {
    it('should return 200 with service info', async () => {
      const res = await request(app).get('/health');
      expect(res.status).toBe(200);
      expect(res.body.status).toBe('ok');
      expect(res.body.service).toBeDefined();
    });
  });

  // ─── POST /api/v1/auth/register ────────────────────────────────────────────
  describe('POST /api/v1/auth/register', () => {
    it('should return 422 for invalid email', async () => {
      const res = await request(app).post('/api/v1/auth/register').send({
        email: 'not-an-email',
        password: 'Test@123',
        firstName: 'John',
        lastName: 'Doe',
      });
      expect(res.status).toBe(422);
      expect(res.body.success).toBe(false);
      expect(res.body.errors).toBeDefined();
    });

    it('should return 422 for weak password', async () => {
      const res = await request(app).post('/api/v1/auth/register').send({
        email: 'test@example.com',
        password: 'weak',
        firstName: 'John',
        lastName: 'Doe',
      });
      expect(res.status).toBe(422);
      expect(res.body.errors).toBeDefined();
    });

    it('should return 422 when firstName is missing', async () => {
      const res = await request(app).post('/api/v1/auth/register').send({
        email: 'test@example.com',
        password: 'Test@123',
        lastName: 'Doe',
      });
      expect(res.status).toBe(422);
    });
  });

  // ─── POST /api/v1/auth/login ───────────────────────────────────────────────
  describe('POST /api/v1/auth/login', () => {
    it('should return 422 for missing password', async () => {
      const res = await request(app).post('/api/v1/auth/login').send({
        email: 'test@example.com',
      });
      expect(res.status).toBe(422);
    });

    it('should return 422 for invalid email format', async () => {
      const res = await request(app).post('/api/v1/auth/login').send({
        email: 'invalid',
        password: 'Test@123',
      });
      expect(res.status).toBe(422);
    });
  });

  // ─── GET /api/v1/auth/me ───────────────────────────────────────────────────
  describe('GET /api/v1/auth/me', () => {
    it('should return 401 when no token provided', async () => {
      const res = await request(app).get('/api/v1/auth/me');
      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it('should return 401 for invalid token', async () => {
      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', 'Bearer invalid-token');
      expect(res.status).toBe(401);
    });
  });

  // ─── POST /api/v1/auth/refresh ──────────────────────────────────────────────
  describe('POST /api/v1/auth/refresh', () => {
    it('should return 401 when no refresh token cookie present', async () => {
      const res = await request(app).post('/api/v1/auth/refresh');
      expect(res.status).toBe(401);
    });
  });

  // ─── Rate Limiting ─────────────────────────────────────────────────────────
  describe('Rate Limiting', () => {
    it('should include rate limit headers in response', async () => {
      const res = await request(app).post('/api/v1/auth/login').send({
        email: 'test@example.com',
        password: 'Test@123',
      });
      expect(res.headers['ratelimit-limit'] || res.headers['x-ratelimit-limit']).toBeDefined();
    });
  });

  // ─── 404 Handler ──────────────────────────────────────────────────────────
  describe('404 Handler', () => {
    it('should return 404 for unknown routes', async () => {
      const res = await request(app).get('/api/v1/nonexistent');
      expect(res.status).toBe(404);
    });
  });
});
