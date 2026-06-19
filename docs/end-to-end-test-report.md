# Veritra End-to-End Functional Test Report

Generated: 2026-06-19

## Test Environment

- Database: `veritra_e2e`
- Backend: `http://localhost:4000/api/v1`
- Frontend: `http://127.0.0.1:5175`
- Seed data: `apps/backend/prisma/seed-demo.ts`
- Live test artifact: `C:\tmp\veritra-e2e-results.json`
- Test window: `2026-06-19T05:39:45.622Z` to `2026-06-19T05:39:53.647Z`
- New case created during test: `CASE-2026-900005`
- New evidence created during test: `EV-900015`

## Executive Summary

The full API-driven investigation lifecycle completed successfully against a migrated and seeded local database. The test created a new case, processed FIR intake, workspace records, timeline entries, evidence, crime scene operations, reports, intelligence, public intelligence, missing-person records, victim portal workflows, analytics, and security/session workflows.

- API workflow steps executed: 89
- API workflow failures: 0
- Direct database persistence checks: 14
- Database check failures: 0
- Frontend route delivery checks: 18
- Frontend route delivery failures: 0

Browser DOM automation could not be executed in this Windows sandbox because the available Node/browser automation runtime failed with `windows sandbox failed: spawn setup refresh`. Frontend verification therefore confirms route delivery from Vite and React app shell mounting HTML, not interactive DOM clicks.

## Module Results

| Module | Steps Executed | Result |
| --- | ---: | --- |
| Authentication | 4 | Pass |
| FIR Intake | 3 | Pass |
| Cases | 4 | Pass |
| Investigation Workspace | 16 | Pass |
| Timeline | 3 | Pass |
| Evidence Vault | 7 | Pass |
| Crime Scene Operations | 9 | Pass |
| Reports | 5 | Pass |
| Intelligence Hub | 3 | Pass |
| Public Intelligence | 4 | Pass |
| Missing Persons | 7 | Pass |
| Victim Portal | 11 | Pass |
| Analytics | 6 | Pass |
| Security | 7 | Pass |

## Workflows Executed

### Authentication

- `POST /api/v1/auth/login`: admin login passed.
- `POST /api/v1/auth/login`: investigating officer login passed.
- `POST /api/v1/auth/login`: SHO login passed.
- `GET /api/v1/auth/me`: current user profile passed.

### FIR Intake

- `POST /api/v1/cases/intake/duplicates`: duplicate complaint detection passed.
- `POST /api/v1/cases/intake/similar`: similar case suggestions passed.
- `POST /api/v1/cases/:caseId/fir`: FIR record creation with PDF upload passed.

### Cases

- `GET /api/v1/users/assignable`: officer lookup passed.
- `POST /api/v1/cases`: case creation with officer assignment and map coordinates passed.
- `PATCH /api/v1/cases/:caseId`: case status update passed.
- `GET /api/v1/cases/:caseId/workspace`: case workspace retrieval passed.

### Investigation Workspace

- `POST /api/v1/cases/:caseId/attachments`: workspace attachment upload passed.
- `POST /api/v1/cases/:caseId/suspects`: suspect creation passed.
- `PATCH /api/v1/cases/:caseId/suspects/:id`: suspect edit passed.
- `GET /api/v1/cases/:caseId/suspects`: suspect list passed.
- `POST /api/v1/cases/:caseId/witnesses`: witness creation passed.
- `PATCH /api/v1/cases/:caseId/witnesses/:id`: witness edit passed.
- `GET /api/v1/cases/:caseId/witnesses`: witness list passed.
- `POST /api/v1/cases/:caseId/victims`: victim creation passed.
- `PATCH /api/v1/cases/:caseId/victims/:id`: victim edit passed.
- `GET /api/v1/cases/:caseId/victims`: victim list passed.
- `POST /api/v1/cases/:caseId/notes`: note creation passed.
- `PATCH /api/v1/cases/:caseId/notes/:id`: note edit passed.
- `GET /api/v1/cases/:caseId/notes`: note list passed.
- `POST /api/v1/cases/:caseId/tasks`: task creation and assignment passed.
- `PATCH /api/v1/cases/:caseId/tasks/:id`: task completion passed.
- `GET /api/v1/cases/:caseId/tasks`: task list passed.

### Timeline

- `POST /api/v1/cases/:caseId/timeline`: manual timeline entry passed.
- `GET /api/v1/cases/:caseId/timeline`: timeline listing passed.
- `GET /api/v1/cases/:caseId/timeline/export?format=JSON`: timeline JSON export passed.

### Evidence Vault

- `POST /api/v1/evidence`: evidence creation passed.
- `PATCH /api/v1/evidence/:evidenceId`: evidence update passed.
- `POST /api/v1/evidence/:evidenceId/files`: evidence file upload and hash generation passed.
- `POST /api/v1/evidence/:evidenceId/files`: duplicate upload detection path accepted and persisted.
- `POST /api/v1/evidence/:evidenceId/transfers`: chain-of-custody transfer passed.
- `GET /api/v1/evidence/:evidenceId`: evidence detail passed.
- `GET /api/v1/evidence?caseId=:caseId`: evidence search passed.

### Crime Scene Operations

- `POST /api/v1/crime-scenes`: session start passed.
- `PATCH /api/v1/crime-scenes/:id`: session note/status update passed.
- `GET /api/v1/crime-scenes/:id`: session detail passed.
- `PATCH /api/v1/crime-scenes/:id/checklist-items/:itemId`: checklist completion passed.
- `POST /api/v1/crime-scenes/:id/photos`: photo attachment passed.
- `POST /api/v1/crime-scenes/:id/voice-notes`: voice note attachment passed.
- `POST /api/v1/crime-scenes/photos/:photoId/convert-to-evidence`: photo-to-evidence conversion passed.
- `POST /api/v1/crime-scenes/voice-notes/:voiceNoteId/convert-to-evidence`: voice-to-evidence conversion passed.
- `POST /api/v1/crime-scenes/:id/complete`: session completion passed.

### Reports

- `POST /api/v1/reports`: investigation report generation passed.
- `GET /api/v1/reports/:id`: report view passed.
- `POST /api/v1/reports/:id/exports`: JSON export passed.
- `POST /api/v1/reports/:id/exports`: PDF export passed.
- `POST /api/v1/reports/court-package`: court package generation passed.

### Intelligence Hub

- `POST /api/v1/intelligence/cases/:caseId/build`: intelligence graph build passed.
- `GET /api/v1/intelligence/cases/:caseId/similar`: similar cases passed.
- `GET /api/v1/intelligence/cases/:caseId/graph`: case graph passed.

### Public Intelligence

- `POST /api/v1/intelligence/public`: controlled public-source search passed.
- `PATCH /api/v1/intelligence/public/results/:resultId/review`: result approval passed.
- `POST /api/v1/intelligence/public/:id/reports`: public intelligence report generation passed.
- `POST /api/v1/intelligence/public/reports/:reportId/attach`: approved intelligence attachment passed.

### Missing Persons

- `POST /api/v1/missing-persons`: missing person registration passed.
- `PATCH /api/v1/missing-persons/:id`: missing person update passed.
- `POST /api/v1/missing-persons/:id/leads`: lead creation passed.
- `PATCH /api/v1/missing-persons/:id/leads/:leadId`: lead verification passed.
- `POST /api/v1/missing-persons/:id/leads/:leadId/evidence`: lead evidence upload passed.
- `POST /api/v1/missing-persons/:id/sightings`: sighting creation passed.
- `PATCH /api/v1/missing-persons/:id`: located status update passed.

### Victim Portal

- `POST /api/v1/portal/manage/access`: portal access grant passed.
- `POST /api/v1/portal/login`: portal login passed.
- `POST /api/v1/portal/manage/appointments`: appointment creation passed.
- `POST /api/v1/portal/manage/document-requests`: document request creation passed.
- `POST /api/v1/portal/manage/notices`: notice send passed.
- `GET /api/v1/portal/me`: portal dashboard passed.
- `GET /api/v1/portal/appointments`: appointment list passed.
- `POST /api/v1/portal/document-requests/:id/upload`: requested document upload passed.
- `GET /api/v1/missing-persons/portal`: portal missing-person view passed.
- `POST /api/v1/missing-persons/portal/:id/leads`: family lead submission passed.
- `POST /api/v1/portal/contact`: contact investigator passed.

### Analytics

- `POST /api/v1/analytics/refresh`: analytics refresh passed.
- `GET /api/v1/analytics/overview`: overview analytics passed.
- `GET /api/v1/analytics/cases`: case analytics passed.
- `GET /api/v1/analytics/officers`: officer analytics passed.
- `GET /api/v1/analytics/investigations`: investigation analytics passed.
- `GET /api/v1/analytics/crime`: crime analytics passed.

### Security

- `POST /api/v1/auth/refresh`: refresh token rotation passed.
- `GET /api/v1/auth/login-history`: login history passed.
- `GET /api/v1/auth/sessions`: active session list passed.
- `POST /api/v1/auth/login`: second session creation passed.
- `GET /api/v1/auth/sessions`: active sessions after second login passed.
- `DELETE /api/v1/auth/sessions/:sessionId`: session revocation passed.
- `POST /api/v1/auth/logout`: logout passed.

## Database Persistence Checks

| Check | Result |
| --- | --- |
| Case persisted | Pass |
| FIR persisted | Pass |
| Status update persisted | Pass |
| Workspace records persisted | Pass |
| Timeline events persisted | Pass |
| Evidence records/files/hashes/transfers persisted | Pass |
| Crime scene session/media persisted | Pass |
| Reports and exports persisted | Pass |
| Intelligence entities/links persisted | Pass |
| Public intelligence persisted and attached | Pass |
| Missing person leads/sightings persisted | Pass |
| Portal access/appointments/documents persisted | Pass |
| Analytics snapshots persisted | Pass |
| Login history and refresh-token revocation persisted | Pass |

## Frontend Route Checks

These routes returned HTTP 200 from the running Vite frontend and included the React app mount node.

| Route | Result |
| --- | --- |
| `/login` | Pass |
| `/dashboard` | Pass |
| `/cases` | Pass |
| `/cases/new` | Pass |
| `/cases/CASE-2026-900005` | Pass |
| `/cases/CASE-2026-900005/evidence` | Pass |
| `/cases/CASE-2026-900005/reports` | Pass |
| `/evidence` | Pass |
| `/crime-scenes` | Pass |
| `/reports` | Pass |
| `/intelligence` | Pass |
| `/intelligence/public` | Pass |
| `/analytics` | Pass |
| `/missing-persons` | Pass |
| `/portal/login` | Pass |
| `/portal/dashboard` | Pass |
| `/security/login-history` | Pass |
| `/security/sessions` | Pass |

## Failures

No product workflow failures were found in the final E2E pass.

| Route | API | Exact Error | Root Cause | Fix |
| --- | --- | --- | --- | --- |
| None | None | None | None | None |

## Working Features

- Authentication and token refresh/logout flow.
- FIR intake with duplicate check, similar case suggestion, FIR record creation, and FIR PDF upload.
- Case creation, assignment, status workflow, map coordinates, and workspace retrieval.
- Suspects, witnesses, victims, notes, tasks, attachments, and task completion.
- Manual and automatic timeline persistence plus JSON export.
- Evidence creation, update, upload, SHA256 hashing, duplicate path, search, detail view, and custody transfer.
- Crime scene sessions, checklists, photos, voice notes, conversion to evidence, and completion.
- Report generation, report viewing, JSON export, PDF export, and court package generation.
- Intelligence graph build, similar case lookup, and graph retrieval.
- Controlled public intelligence search, review, report generation, and attachment to case.
- Missing person registration, leads, sightings, evidence attachment, and located status.
- Victim portal access, login, appointments, document requests/uploads, notices, contact flow, and family lead submission.
- Analytics refresh and all analytics read endpoints.
- Login history, active sessions, session revocation, refresh rotation, and logout.

## Broken Features

None found in the final executed API/database pass.

## Demo Blocking Issues

None found for the tested local demo workflow.

## Production Blocking Issues

No production-blocking product failure was found in the executed happy path. The remaining verification gap is environmental: interactive browser DOM automation was unavailable in this sandbox, so frontend interaction testing should be repeated with Playwright/Cypress or a real browser before production signoff.

## Final Result

The tested Veritra workflow can create a new case and process it through the complete investigation lifecycle without API crashes, broken persistence, or database integrity failures in the local E2E environment.
