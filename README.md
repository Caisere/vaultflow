# VaultFlow

A financial transaction & risk monitoring platform API built with TypeScript, Express, PostgreSQL, Redis, and BullMQ.

## Features

### Completed
- **Authentication & Sessions:** Registration, email OTP verification, login/logout, JWT access + refresh token rotation, HTTP-only cookies, and CSRF protection (`/api/v1/auth`).
- **Merchants & Memberships:** Create merchants, list user merchants, invite members via email, accept invitations, and manage merchant members (`/api/v1/merchants`).
- **API Keys:** Create, list, inspect, update metadata, rotate (with grace period), and revoke environment-scoped (`TEST` / `LIVE`) merchant API keys (`/api/v1/merchants/:merchantId/api-keys`).
- **API Docs & Health:** Health check (`/api/v1/health`), OpenAPI JSON (`/openapi.json`), Scalar (`/docs`), and Swagger UI (`/swagger-docs`).

### In Progress
- **Transaction Creation & Processing:** Idempotent transaction submission (`/api/v1/transactions`), async risk-rule evaluation, outbox event publishing, signed webhook delivery, and delivery recovery scheduling.

### Not Started
- **Merchant Transaction Querying:** List and inspect merchant transactions (`/api/v1/merchants/:merchantId/transactions`).
- **Webhook Management:** Endpoints to create/manage webhook endpoints, event subscriptions, and inspect delivery logs.
- **Risk Rules Management:** API endpoints to configure and manage merchant risk rules.
- **Plans & Subscriptions:** Billing plans and merchant subscription management (`plans`, `merchant_subscriptions`).
- **Audit Logs:** Recording and querying audit events (`audit_logs`).

## Project Startup

1. **Install dependencies:**
   ```bash
   pnpm install
   ```

2. **Configure environment:**
   ```bash
   cp .env.example .env
   ```
   Ensure required variables in `.env` (including `MAXIMUM_RECOVERY_ATTEMPT`) are set.

3. **Start PostgreSQL & Redis:**
   ```bash
   pnpm docker:up
   ```

4. **Run database migrations:**
   ```bash
   pnpm db:migrate
   ```

5. **Start the API server:**
   ```bash
   pnpm dev
   ```

6. **Start background publishers (optional, for outbox & webhook recovery):**
   ```bash
   pnpm outbox:publisher
   pnpm delivery:recovery:scheduler
   ```
