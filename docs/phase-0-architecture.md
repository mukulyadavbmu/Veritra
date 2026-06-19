# Phase 0 Architecture

## Product Identity

Project name: **Veritra**

Tagline: **Veritra: One Platform. Every Investigation.**

The platform is case-centric. Every investigation record, workflow action, timeline event, evidence record, communication, and audit log must link back to a unique Case ID.

Canonical Case ID format:

```text
CASE-YYYY-NNNNNN
```

Example:

```text
CASE-2026-000123
```

## System Architecture

```mermaid
flowchart LR
  Browser["React Web App\nVite + Tailwind"] --> Api["Express API\n/api/v1"]
  Api --> Auth["Auth/RBAC Layer\nJWT + Refresh Tokens"]
  Api --> Services["Domain Services"]
  Services --> Repos["Repositories"]
  Repos --> Prisma["Prisma ORM"]
  Prisma --> Postgres["PostgreSQL"]
  Services --> Events["Domain Event Publisher"]
  Events --> Timeline["Timeline Event Writer"]
  Events --> Audit["Audit Log Writer"]
```

## Frontend and Backend Boundaries

Frontend owns:

- Presentation and navigation
- Login form and session storage
- Authenticated route protection
- Dashboard shell
- Case workspace shell
- API client boundaries

Backend owns:

- Authentication and token issuance
- Role and permission authorization
- Case ID generation rules
- Database writes and consistency
- Timeline event creation
- Audit log creation
- Validation and error contracts

## Service Structure

Backend modules are organized by domain:

- `auth`: login, refresh tokens, current user session
- `cases`: case workspace boundary and future case operations
- `health`: operational status
- `audit`: planned module for audit inspection
- `timeline`: planned module for case timeline reads and writes

Each business module should use:

- `*.routes.ts` for HTTP route definitions
- `*.controller.ts` for request/response handling
- `*.schemas.ts` for Zod validation
- `*.service.ts` for business logic
- `*.repository.ts` for persistence access

## Event Architecture

Phase 0 defines a synchronous domain event pattern. Any future state-changing service should emit internal domain events that are handled by timeline and audit writers in the same transaction when possible.

Initial event categories:

- `CASE_CREATED`
- `CASE_UPDATED`
- `OFFICER_ASSIGNED`
- `STATUS_CHANGED`
- `NOTE_ADDED`
- `SYSTEM_EVENT`

Rules:

- User-facing investigation events become `timeline_events`.
- Security and compliance events become `audit_logs`.
- Every event that affects a case must include the internal case UUID and public Case ID context.
- Event handlers must be idempotent where retry is possible.

