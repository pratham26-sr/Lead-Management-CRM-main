import 'dotenv/config';
import express, { Express, Request, Response } from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import swaggerUi from 'swagger-ui-express';
import { createBullBoard } from '@bull-board/api';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { ExpressAdapter } from '@bull-board/express';
import { Role } from '@prisma/client';

import { env } from './config/app.config';
import { swaggerSpec } from './config/swagger.config';
import { globalRateLimiter } from './core/middleware/rateLimiter.middleware';
import { errorHandler } from './core/middleware/errorHandler.middleware';
import { notFoundHandler } from './core/middleware/notFound.middleware';
import { authenticate } from './core/middleware/authenticate.middleware';
import { authorize } from './core/middleware/authorize.middleware';
import { morganStream } from './shared/logger';

// ─── Route Imports ────────────────────────────────────────────────────────────
import { authRouter } from './modules/auth/auth.routes';
import { usersRouter } from './modules/users/users.routes';
import { leadsRouter } from './modules/leads/leads.routes';
import { auditLogsRouter } from './modules/audit-logs/audit-logs.routes';
import { leadSourcesRouter } from './modules/lead-sources/lead-sources.routes';
import { followUpsRouter } from './modules/follow-ups/follow-ups.routes';
import { notificationsRouter } from './modules/notifications/notifications.routes';
import { leadStagesRouter } from './modules/lead-stages/lead-stages.routes';
import { reportsRouter } from './modules/reports/reports.routes';
import campaignsRouter from './modules/campaigns/campaigns.routes';
import { realtimeRouter } from './modules/realtime/realtime.routes';
import { EventDispatcher } from './core/services/event-dispatcher.service';

// ─── Queue Imports (for Bull Board) ──────────────────────────────────────────
import { leadAssignmentQueue, leadNotificationQueue, cleanupQueue } from './jobs/queue';

export function createApp(): Express {
  const app = express();

  // ─── Security Middleware ─────────────────────────────────────────────────────
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"], // Required for Swagger UI
          scriptSrc: ["'self'", "'unsafe-inline'"], // Required for Swagger UI
          imgSrc: ["'self'", 'data:', 'https:'],
        },
      },
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  // ─── CORS ────────────────────────────────────────────────────────────────────
  const allowedOrigins = env.ALLOWED_ORIGINS.split(',').map((o) => o.trim());
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin) {
          // Allow null-origin only in development (curl, Postman, etc.)
          if (process.env.NODE_ENV === 'development') return callback(null, true)
          return callback(new Error('Not allowed by CORS'))
        }
        if (allowedOrigins.includes(origin)) {
          callback(null, true);
        } else {
          callback(new Error(`CORS: Origin ${origin} not allowed`));
        }
      },
      credentials: true, // Required for HTTP-only cookies
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-ID'],
      exposedHeaders: ['X-Total-Count', 'X-Request-ID'],
    }),
  );

  // ─── Request Parsing ─────────────────────────────────────────────────────────
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ extended: true, limit: '10mb' }));
  app.use(cookieParser(env.COOKIE_SECRET));
  app.use(compression());

  // ─── Request ID ──────────────────────────────────────────────────────────────
  app.use((req, _res, next) => {
    req.requestId = (req.headers['x-request-id'] as string) ?? crypto.randomUUID();
    next();
  });

  // ─── HTTP Logging (Morgan) ───────────────────────────────────────────────────
  if (env.NODE_ENV !== 'test') {
    app.use(
      morgan(
        env.NODE_ENV === 'development'
          ? 'dev'
          : ':remote-addr - :method :url :status :res[content-length] - :response-time ms',
        { stream: morganStream },
      ),
    );
  }

  // ─── Rate Limiting ───────────────────────────────────────────────────────────
  app.use(globalRateLimiter);

  // TODO: Add authenticated /leads/:id/documents/:key endpoint for document downloads.

  // ─── Health Check ────────────────────────────────────────────────────────────
  /**
   * @openapi
   * /health:
   *   get:
   *     tags: [Health]
   *     summary: Health check endpoint
   *     security: []
   *     responses:
   *       200:
   *         description: Service is healthy
   */
  app.get('/health', (_req: Request, res: Response) => {
    res.status(200).json({
      status: 'ok',
      service: env.APP_NAME,
      environment: env.NODE_ENV,
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    });
  });

  // ─── API Routes ──────────────────────────────────────────────────────────────
  const apiPrefix = `/api/${env.API_VERSION}`;

  app.use(`${apiPrefix}/auth`, authRouter);
  app.use(`${apiPrefix}/users`, usersRouter);
  app.use(`${apiPrefix}/leads`, leadsRouter);
  app.use(`${apiPrefix}/audit-logs`, auditLogsRouter);
  app.use(`${apiPrefix}/lead-sources`, leadSourcesRouter);
  app.use(`${apiPrefix}/follow-ups`, followUpsRouter);
  app.use(`${apiPrefix}/notifications`, notificationsRouter);
  app.use(`${apiPrefix}/lead-stages`, leadStagesRouter);
  app.use(`${apiPrefix}/reports`, reportsRouter);
  app.use(`${apiPrefix}/campaigns`, campaignsRouter);
  app.use(`${apiPrefix}/realtime`, realtimeRouter);

  // ─── Swagger UI ──────────────────────────────────────────────────────────────
  app.use(
    '/api/docs',
    swaggerUi.serve,
    swaggerUi.setup(swaggerSpec, {
      explorer: true,
      customSiteTitle: `${env.APP_NAME} API Docs`,
      customCss: '.swagger-ui .topbar { background-color: #1a1a2e; }',
      swaggerOptions: {
        persistAuthorization: true,
        displayRequestDuration: true,
        filter: true,
        tagsSorter: 'alpha',
      },
    }),
  );

  // ─── BullMQ Dashboard (SUPER_ADMIN only) ──────────────────────────────────
  const serverAdapter = new ExpressAdapter();
  serverAdapter.setBasePath(env.BULL_BOARD_PATH);

  createBullBoard({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    queues: [
      new BullMQAdapter(leadAssignmentQueue) as any,
      new BullMQAdapter(leadNotificationQueue) as any,
      new BullMQAdapter(cleanupQueue) as any,
    ],
    serverAdapter,
  });

  app.use(
    env.BULL_BOARD_PATH,
    authenticate,
    authorize(Role.SUPER_ADMIN),
    serverAdapter.getRouter(),
  );

  // ─── 404 & Error Handler (must be last) ──────────────────────────────────────
  app.use(notFoundHandler);
  app.use(errorHandler);

  // ─── Initialize Realtime Dispatcher ──────────────────────────────────────────
  EventDispatcher.init();

  return app;
}
