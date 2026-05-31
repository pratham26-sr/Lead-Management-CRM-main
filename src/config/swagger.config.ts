import swaggerJsdoc from 'swagger-jsdoc';
import { env } from './app.config';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: env.APP_NAME,
      version: '1.0.0',
      description: `
## AI-Powered CRM for Lead Management

Production-ready CRM backend with JWT authentication, RBAC, lead management,
activity timelines, BullMQ job processing, and comprehensive audit logging.

### Authentication
All protected endpoints require a Bearer JWT access token in the Authorization header.
Refresh tokens are managed via HTTP-only cookies automatically.

### RBAC Roles
- **SUPER_ADMIN**: Full system access
- **ADMIN**: Org-level management
- **SALES_USER**: Own leads only
      `,
      contact: {
        name: 'CRM API Support',
        email: 'support@crm.com',
      },
      license: {
        name: 'MIT',
      },
    },
    servers: [
      {
        url: `http://localhost:${env.PORT}/api/${env.API_VERSION}`,
        description: 'Development Server',
      },
      {
        url: `https://api.crm.com/api/${env.API_VERSION}`,
        description: 'Production Server',
      },
    ],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'Enter your JWT access token',
        },
      },
      schemas: {
        // ─── Pagination ───────────────────────────────────────────────────────
        PaginationMeta: {
          type: 'object',
          properties: {
            total: { type: 'integer', example: 100 },
            page: { type: 'integer', example: 1 },
            limit: { type: 'integer', example: 10 },
            totalPages: { type: 'integer', example: 10 },
            hasNextPage: { type: 'boolean', example: true },
            hasPrevPage: { type: 'boolean', example: false },
          },
        },
        // ─── Error ────────────────────────────────────────────────────────────
        ApiError: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: false },
            message: { type: 'string', example: 'An error occurred' },
            errors: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  field: { type: 'string' },
                  message: { type: 'string' },
                },
              },
            },
          },
        },
        // ─── Success ──────────────────────────────────────────────────────────
        ApiSuccess: {
          type: 'object',
          properties: {
            success: { type: 'boolean', example: true },
            message: { type: 'string', example: 'Operation successful' },
            data: { type: 'object' },
          },
        },
      },
      responses: {
        Unauthorized: {
          description: 'Unauthorized — Invalid or missing JWT token',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ApiError' },
            },
          },
        },
        Forbidden: {
          description: 'Forbidden — Insufficient role permissions',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ApiError' },
            },
          },
        },
        NotFound: {
          description: 'Resource not found',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ApiError' },
            },
          },
        },
        ValidationError: {
          description: 'Validation error — Invalid request body/params',
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ApiError' },
            },
          },
        },
        TooManyRequests: {
          description: 'Too Many Requests — Rate limit exceeded',
        },
      },
    },
    security: [{ BearerAuth: [] }],
    tags: [
      { name: 'Health', description: 'Health check endpoints' },
      { name: 'Auth', description: 'Authentication — register, login, refresh, logout' },
      { name: 'Users', description: 'User management (ADMIN+)' },
      { name: 'Leads', description: 'Lead management' },
      { name: 'Lead Activities', description: 'Lead activity timeline' },
      { name: 'Audit Logs', description: 'Audit trail (ADMIN+)' },
    ],
  },
  apis: ['./src/modules/**/*.docs.ts', './src/modules/**/*.routes.ts', './src/app.ts'],
};

export const swaggerSpec = swaggerJsdoc(options);
