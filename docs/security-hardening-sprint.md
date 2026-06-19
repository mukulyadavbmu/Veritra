# Veritra Security & Production Hardening Sprint

## Scope

This sprint hardens the completed Phase 0-8 platform without adding the Public-Source Intelligence Assistant or future modules.

## Backend Hardening

### Case-Level Authorization

`CaseAccessService` centralizes case visibility rules:

- `ADMIN` and `SHO` can access all cases through role scope.
- Other officers can access cases they created or active cases assigned to them.
- Case, evidence, reports, intelligence, and missing person APIs now assert case access before returning or mutating case-scoped data.
- Intelligence entity detail hides linked cases outside the current user's case scope.

### Refresh Token Lifecycle

`refresh_tokens` stores refresh token hashes, issue/expiry time, revocation time, and device metadata.

Implemented behavior:

- Login persists a hashed refresh token.
- Refresh rotates the token by revoking the previous token and issuing a new token.
- Logout revokes the submitted refresh token.
- Reuse detection revokes all active tokens for the user and records an audit entry.

### Upload Security

`secureUpload` enforces policy-based upload controls:

- MIME allowlists by upload surface.
- Magic-byte verification for images, PDFs, Office documents, audio, and video.
- Size policies for evidence, portal documents, and missing person lead attachments.
- Rejected uploads generate audit logs with file metadata and rejection reason.

### Pagination

`parsePagination` and `paginated` provide a reusable framework for:

- Cases
- Evidence
- Reports
- Timeline
- Audit logs
- Intelligence entities
- Missing persons

Supported query params:

- `page`
- `limit`
- `sort`
- `direction`

### Domain Events

`DomainEventService` centralizes timeline and audit creation. Case, evidence, reports, missing person, intelligence, auth reuse detection, and upload rejection paths now write through shared event infrastructure.

### Analytics Optimization

Analytics read endpoints now use cached snapshots when available and compute read-only metrics when no snapshot exists. Snapshot generation is moved to:

`POST /api/v1/analytics/refresh`

`AnalyticsRefreshService` performs explicit snapshot refresh for all analytics areas.

## Frontend Hardening

### TanStack Query

TanStack Query is installed and configured with:

- 60 second stale time.
- 10 minute garbage collection time.
- Limited retry policy.
- Disabled focus refetching.

The case list uses query caching as the first migrated core workflow.

### Shared Components

Reusable UI components added:

- `KpiCard`
- `DataTable`
- `Tabs`
- `EmptyState`
- `LoadingState`

### Bundle Optimization

Route-level lazy loading and Suspense boundaries split feature pages into separate chunks. The production build no longer emits the previous oversized main chunk warning.

## New/Updated Endpoints

- `POST /api/v1/auth/logout`
- `GET /api/v1/cases/:caseId/timeline`
- `GET /api/v1/cases/:caseId/audit-logs`
- `GET /api/v1/intelligence/entities`
- `POST /api/v1/analytics/refresh`

## Operational Notes

- Run `npm run prisma:generate` after applying the hardening migration.
- Apply migration `20260618000300_security_hardening_sprint` before deploying backend changes.
- Existing list endpoints continue returning `data`; paginated endpoints also include `meta`.
