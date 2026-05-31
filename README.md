# AI-Powered CRM for Lead Management — Backend

[![Node.js](https://img.shields.io/badge/Node.js-20.x-green)](https://nodejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue)](https://typescriptlang.org)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-blue)](https://postgresql.org)
[![Prisma](https://img.shields.io/badge/Prisma-5.x-purple)](https://prisma.io)

Production-ready CRM backend with JWT authentication, RBAC, lead management, activity timelines, BullMQ job processing, and audit logging.

---

## 🏗 Architecture

```
Feature-Based Modular Monolith → Ready for Microservice Extraction
```

**Pattern**: Repository → Service → Controller  
**Auth**: JWT Access Tokens (15m) + HTTP-only Refresh Token Cookies (7d) with rotation  
**RBAC**: SUPER_ADMIN | ADMIN | SALES_USER  

---

## 📋 Prerequisites

- Node.js >= 20.0.0
- PostgreSQL 16
- Redis 7
- Docker & Docker Compose (optional)

---

## 🚀 Quick Start

### 1. Clone & Install

```bash
git clone <repo-url>
cd crm-backend
npm install
```

### 2. Configure Environment

```bash
cp .env.example .env
# Edit .env with your values
```

### 3. Database Setup

```bash
# Generate Prisma client
npm run prisma:generate

# Run migrations
npm run prisma:migrate

# Seed database (creates Super Admin)
npm run prisma:seed
```

### 4. Start Development Server

```bash
npm run dev
```

### 5. Access

| Service | URL |
|---|---|
| API | http://localhost:3000/api/v1 |
| Swagger Docs | http://localhost:3000/api/docs |
| BullMQ Dashboard | http://localhost:3000/admin/queues |
| Health Check | http://localhost:3000/health |

---

## 🐳 Docker

```bash
# Start all services (app + postgres + redis)
docker-compose -f docker/docker-compose.yml up -d

# View logs
docker-compose -f docker/docker-compose.yml logs -f app

# Stop
docker-compose -f docker/docker-compose.yml down
```

---

## 🔑 Default Credentials (after seed)

| Role | Email | Password |
|---|---|---|
| Super Admin | superadmin@crm.com | SuperAdmin@123 |

---

## 📁 Folder Structure

```
crm-backend/
├── prisma/               # Schema, migrations, seeder
├── src/
│   ├── config/           # Environment & app configuration
│   ├── core/             # Zero-business-logic infrastructure
│   │   ├── errors/       # Custom error classes
│   │   ├── middleware/   # Global middleware
│   │   ├── types/        # TypeScript global types
│   │   └── utils/        # Pure utility functions
│   ├── shared/           # Business-aware shared services
│   │   └── storage/      # StorageProvider abstraction
│   ├── modules/          # Feature modules (each = potential microservice)
│   │   ├── auth/
│   │   ├── users/
│   │   ├── leads/
│   │   ├── lead-activities/
│   │   └── audit-logs/
│   ├── jobs/             # BullMQ queues, workers, processors
│   ├── app.ts            # Express app factory
│   └── server.ts         # HTTP server entry point
├── tests/                # Jest/Supertest tests
└── docker/               # Docker configuration
```

---

## 🔒 RBAC Permissions

| Action | SUPER_ADMIN | ADMIN | SALES_USER |
|---|---|---|---|
| Manage users | ✅ | ✅ | ❌ |
| Delete users | ✅ | ❌ | ❌ |
| View all leads | ✅ | ✅ | Own only |
| Assign leads | ✅ | ✅ | ❌ |
| View audit logs | ✅ | ✅ | ❌ |
| BullMQ dashboard | ✅ | ❌ | ❌ |

---

## 🧪 Testing

```bash
# Run all tests
npm test

# Watch mode
npm run test:watch

# Coverage report
npm run test:coverage
```

---

## 📡 API Endpoints

### Auth
- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/refresh`
- `POST /api/v1/auth/logout`
- `GET  /api/v1/auth/me`

### Users
- `GET    /api/v1/users`
- `GET    /api/v1/users/:id`
- `POST   /api/v1/users`
- `PATCH  /api/v1/users/:id`
- `DELETE /api/v1/users/:id`

### Leads
- `GET    /api/v1/leads`
- `GET    /api/v1/leads/:id`
- `POST   /api/v1/leads`
- `PATCH  /api/v1/leads/:id`
- `DELETE /api/v1/leads/:id`
- `PATCH  /api/v1/leads/:id/assign`
- `GET    /api/v1/leads/:id/activities`
- `POST   /api/v1/leads/:id/activities`

### Audit Logs
- `GET /api/v1/audit-logs`

---

## 🔐 Security

- Helmet (14 HTTP security headers)
- CORS whitelist
- Rate limiting (global + auth-specific)
- bcrypt password hashing (12 rounds)
- JWT refresh token rotation
- Refresh tokens stored as bcrypt hashes
- Zod input validation with unknown field stripping
- Parameterized queries via Prisma (no SQL injection)
- Error sanitization (no stack traces in production)

---

## 📜 License

MIT
