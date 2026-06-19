# API Standards

## Base URL

```text
/api/v1
```

## Response Envelope

Successful responses:

```json
{
  "data": {}
}
```

Error responses:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed.",
    "details": {}
  }
}
```

## Authentication

Access tokens use:

```http
Authorization: Bearer <access-token>
```

Refresh tokens are submitted to:

```http
POST /api/v1/auth/refresh
```

## Phase 0 Endpoints

```text
GET  /api/v1/health
POST /api/v1/auth/login
POST /api/v1/auth/refresh
GET  /api/v1/auth/me
GET  /api/v1/cases/:caseId/workspace
```

## Phase 1 Endpoints

```text
GET    /api/v1/users/assignable

GET    /api/v1/cases
POST   /api/v1/cases
PATCH  /api/v1/cases/:caseId
GET    /api/v1/cases/:caseId/workspace

GET    /api/v1/cases/:caseId/suspects
POST   /api/v1/cases/:caseId/suspects
PATCH  /api/v1/cases/:caseId/suspects/:id

GET    /api/v1/cases/:caseId/witnesses
POST   /api/v1/cases/:caseId/witnesses
PATCH  /api/v1/cases/:caseId/witnesses/:id

GET    /api/v1/cases/:caseId/victims
POST   /api/v1/cases/:caseId/victims
PATCH  /api/v1/cases/:caseId/victims/:id

GET    /api/v1/cases/:caseId/notes
POST   /api/v1/cases/:caseId/notes
PATCH  /api/v1/cases/:caseId/notes/:id

GET    /api/v1/cases/:caseId/tasks
POST   /api/v1/cases/:caseId/tasks
PATCH  /api/v1/cases/:caseId/tasks/:id
```

Phase 1 intentionally excludes evidence, crime scene collection, intelligence, analytics, reports, missing persons, victim portal, and public-source intelligence endpoints.

## Phase 2 Evidence Endpoints

```text
GET    /api/v1/evidence
POST   /api/v1/evidence
GET    /api/v1/evidence/case/:caseId
GET    /api/v1/evidence/:evidenceId
PATCH  /api/v1/evidence/:evidenceId
POST   /api/v1/evidence/:evidenceId/files
POST   /api/v1/evidence/:evidenceId/transfers
```

Evidence uploads use `multipart/form-data` with a `file` field.

Phase 2 intentionally excludes crime scene mobile app, victim portal, intelligence hub features other than evidence source verification, analytics, reports, missing persons, entity graph, case similarity search, and public-source intelligence assistant.

## Phase 3 Crime Scene Endpoints

```text
GET    /api/v1/crime-scenes
POST   /api/v1/crime-scenes
GET    /api/v1/crime-scenes/:id
PATCH  /api/v1/crime-scenes/:id
PATCH  /api/v1/crime-scenes/:id/checklist-items/:itemId
POST   /api/v1/crime-scenes/:id/photos
POST   /api/v1/crime-scenes/:id/voice-notes
POST   /api/v1/crime-scenes/:id/complete
POST   /api/v1/crime-scenes/:id/observations/convert-to-evidence
POST   /api/v1/crime-scenes/photos/:photoId/convert-to-evidence
POST   /api/v1/crime-scenes/voice-notes/:voiceNoteId/convert-to-evidence
GET    /api/v1/crime-scenes/sync-queue
POST   /api/v1/crime-scenes/sync-queue
```

Media uploads use `multipart/form-data` with a `file` field.

Phase 3 intentionally excludes victim portal, intelligence hub, case similarity search, entity link graph, public-source intelligence assistant, reports, analytics, missing person module, and future features.

## Phase 4 Reports Endpoints

```text
GET    /api/v1/reports
POST   /api/v1/reports
POST   /api/v1/reports/court-package
GET    /api/v1/reports/:id
POST   /api/v1/reports/:id/exports
```

Report exports support `PDF` and `JSON`.

Phase 4 intentionally excludes analytics, intelligence hub, case similarity search, entity link graph, public-source intelligence assistant, victim portal, and missing person module.

## Phase 6 Analytics Endpoints

```text
GET    /api/v1/analytics/overview
GET    /api/v1/analytics/cases
GET    /api/v1/analytics/officers
GET    /api/v1/analytics/investigations
GET    /api/v1/analytics/crime
```

Analytics endpoints return computed KPI, table, trend, and distribution payloads in the standard response envelope.

Phase 6 intentionally excludes victim portal, public-source intelligence assistant, missing person module, and future features.

## Phase 7 Victim/Witness Portal Endpoints

```text
POST   /api/v1/portal/login
GET    /api/v1/portal/me
GET    /api/v1/portal/appointments
GET    /api/v1/portal/document-requests
POST   /api/v1/portal/document-requests/:id/upload
GET    /api/v1/portal/notifications
POST   /api/v1/portal/notifications/:id/read
POST   /api/v1/portal/contact

GET    /api/v1/portal/manage/cases/:caseId/users
POST   /api/v1/portal/manage/access
PATCH  /api/v1/portal/manage/users/:id/revoke
POST   /api/v1/portal/manage/appointments
POST   /api/v1/portal/manage/document-requests
POST   /api/v1/portal/manage/notices
```

Portal public endpoints use portal access tokens. Portal management endpoints use the normal officer JWT and RBAC flow.

Phase 7 intentionally excludes public-source intelligence assistant, missing person module, and future modules.

## Phase 8 Missing Person Endpoints

```text
GET    /api/v1/missing-persons
POST   /api/v1/missing-persons
GET    /api/v1/missing-persons/case/:caseId
GET    /api/v1/missing-persons/:id
PATCH  /api/v1/missing-persons/:id
POST   /api/v1/missing-persons/:id/leads
PATCH  /api/v1/missing-persons/:id/leads/:leadId
POST   /api/v1/missing-persons/:id/leads/:leadId/evidence
POST   /api/v1/missing-persons/:id/sightings

GET    /api/v1/missing-persons/portal
POST   /api/v1/missing-persons/portal/:id/leads
POST   /api/v1/missing-persons/portal/:id/sightings
```

Phase 8 intentionally excludes public-source intelligence assistant and future modules.

## Naming

- URLs use kebab-case where needed.
- JSON fields use camelCase.
- Database columns use snake_case.
- Public case references use `caseId`.
- Internal database keys use UUIDs.

## Pagination

Future list endpoints should use cursor pagination:

```text
GET /api/v1/cases?limit=25&cursor=<opaque-cursor>
```

## Validation

All request bodies, params, and query strings must be validated with Zod before reaching service logic.
