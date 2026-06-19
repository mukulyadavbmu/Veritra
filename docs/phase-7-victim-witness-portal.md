# Phase 7 Victim/Witness Portal

Phase 7 implements only Module 7: Victim/Witness Portal.

## Scope

Implemented portal capabilities:

- Portal access grants and revocation
- Token-based victim/witness portal login
- Public case status and progress view
- Appointments
- Notifications
- Document requests and document upload
- Contact investigator request capture

## Database Models

- `portal_users`
- `portal_access_tokens`
- `appointments`
- `notifications`
- `document_requests`

Document uploads are stored as `DOCUMENT` evidence records and linked back to `document_requests.uploadedFileId`.

## Public Portal Visibility

The portal exposes only public-facing case states:

- Investigation Started
- Evidence Analysis Ongoing
- Chargesheet Prepared
- Sent To Court
- Closed

The portal does not expose:

- Internal notes
- Suspect details
- Intelligence data
- Officer notes

## Backend Endpoints

### Public Portal

```text
POST   /api/v1/portal/login
GET    /api/v1/portal/me
GET    /api/v1/portal/appointments
GET    /api/v1/portal/document-requests
POST   /api/v1/portal/document-requests/:id/upload
GET    /api/v1/portal/notifications
POST   /api/v1/portal/notifications/:id/read
POST   /api/v1/portal/contact
```

Public portal endpoints use the portal access token as:

```http
Authorization: Bearer <portal-token>
```

### Investigator Management

```text
GET    /api/v1/portal/manage/cases/:caseId/users
POST   /api/v1/portal/manage/access
PATCH  /api/v1/portal/manage/users/:id/revoke
POST   /api/v1/portal/manage/appointments
POST   /api/v1/portal/manage/document-requests
POST   /api/v1/portal/manage/notices
```

Management endpoints require normal officer JWT authentication and case permissions.

## Timeline Events

- `PORTAL_ACCESS_GRANTED`
- `DOCUMENT_REQUESTED`
- `DOCUMENT_UPLOADED`
- `APPOINTMENT_CREATED`
- `NOTICE_SENT`

## Audit Events

- `PORTAL_ACCESS_GRANTED`
- `PORTAL_ACCESS_REVOKED`
- `DOCUMENT_REQUESTED`
- `DOCUMENT_UPLOADED`
- `APPOINTMENT_CREATED`
- `NOTICE_SENT`

## Frontend

Implemented pages:

- `/portal/login`
- `/portal/dashboard`
- `/portal/appointments`
- `/portal/documents`
- `/portal/notifications`
- `/portal-management`

## Explicit Exclusions

- Public-Source Intelligence Assistant
- Missing Person Module
- Future modules
