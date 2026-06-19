# Veritra Full System Audit

Audit date: 2026-06-19

Scope: verification and stabilization of implemented Veritra modules after Phases 0-9, demo dataset creation, and Android packaging. This audit did not add new product modules.

## 1. Working Features

Verified by TypeScript build, Prisma validation, clean migration application, demo seed execution, HTTP route checks, and live backend API smoke tests against an isolated `veritra_audit` PostgreSQL database.

| Area | Status | Evidence |
| --- | --- | --- |
| Authentication | Working | Staff login, refresh token rotation, logout revocation, active sessions, login history endpoints returned successfully. |
| FIR and complaint intake | Working with caveat | APIs and UI routes exist for case creation, FIR upload, duplicate detection, similar case suggestion, location fields, officer assignment, and priority. Demo data includes FIR records. Browser form submission was not visually exercised. |
| Investigation workspace | Working | Case workspace endpoint for `CASE-2026-900001` returned successfully. Demo data includes overview, suspects, witnesses, victims, notes, tasks, attachments, timeline, audit, evidence, reports, analytics, and public intelligence. |
| Evidence vault | Working | Evidence list and `EV-900001` detail endpoint returned successfully. Demo seed includes files, metadata, SHA256 hashes, QR code values, barcode values, and custody transfer. |
| Crime scene operations | Working | Crime scene list endpoint returned successfully. Demo seed includes sessions, checklist items, photos, voice notes, and evidence links. |
| Reports | Working | Reports list endpoint returned successfully. Demo seed includes case summary, evidence report, investigation report, court package, and PDF/JSON export records. |
| Intelligence hub | Working | Similar case, entity links, graph, public intelligence list endpoints returned successfully. Demo seed links two vehicle theft cases. |
| Analytics | Working after fix | Overview, cases, officers, investigations, and crime endpoints returned successfully. Demo snapshot shape was fixed to match frontend expectations. |
| Missing person | Working | Missing-person staff and portal endpoints returned successfully. Demo seed includes registration, leads, sightings, and portal integration. |
| Victim/witness portal | Working after fix | Portal login, dashboard, appointments, documents, notifications, contact investigator, and portal missing-person endpoints returned successfully. Demo token was fixed to pass schema validation. |
| Public intelligence | Working | Public search list endpoint returned successfully. Demo seed includes approved public result, report, risk indicators, and entity graph integration. |
| Security and audit | Working with caveat | Case-level authorization middleware exists, upload validation exists, refresh token lifecycle works, login history and session APIs work. Tokens still use `localStorage`. |
| Android compatibility | Improved | Source API clients now use shared API base URL logic including Capacitor emulator fallback. Physical-device builds still require `VITE_API_BASE_URL` set to a reachable backend URL. |

## 2. Broken Features

These were found and fixed during the audit:

| Issue | Root Cause | Fix |
| --- | --- | --- |
| Fresh database migrations failed | The first migration assumed Phase 0 enums/tables already existed. | Added `20260617000000_phase_0_foundation` baseline migration. Clean `veritra_audit` database applied all 12 migrations successfully. |
| Demo victim portal login failed | Seeded token `PORTAL-DEMO-RIYA-2026` was shorter than `portalLoginSchema` minimum 24 characters. | Changed token to `PORTAL-DEMO-RIYA-2026-ACCESS` in seed and docs. |
| Analytics dashboard could crash on seeded overview | Demo `OVERVIEW` snapshot did not include `taskAnalytics`, `evidenceCount`, and other fields expected by frontend. | Updated `seed-demo.ts` analytics snapshots to match the frontend/API contract. |
| Hardcoded API base URLs in feature APIs | Portal, missing-person portal, and timeline export bypassed shared HTTP base URL handling. | Added `getApiBaseUrl()` and switched those API modules to shared base URL logic. |
| Frontend did not use refresh/logout lifecycle | UI stored refresh token but never called `/auth/refresh` or `/auth/logout`. | Added one-time refresh retry in shared HTTP client and server-side logout call in `AuthProvider`. |
| Dashboard showed static zero metrics | `DashboardShell` had hardcoded metric values. | Dashboard now fetches analytics overview with loading/error states. |
| Staff app navigation was inaccessible on mobile | Sidebar was hidden under `md:block` with no mobile replacement. | Added a mobile header and collapsible navigation menu. |

## 3. Missing Features

These are product gaps, not broken implementations:

| Gap | Severity | Notes |
| --- | --- | --- |
| Citizen public complaint filing | Major | There is no unauthenticated citizen complaint/FIR intake route. Current complaint creation is officer-authenticated only. |
| Citizen missing-person registration | Major | Missing-person family submission exists only after portal access. There is no public citizen registration flow. |
| Citizen public status tracking | Major | Victim/witness portal supports authorized status tracking, but there is no public case-status tracker. |
| Native mobile app | Expected | Android packaging exists through Capacitor, but no native mobile app implementation exists. This matches prior scope limits. |
| Visual browser QA | Medium | Browser automation plugin failed to initialize in this environment, so route rendering was verified by HTTP serving, build, static source review, and API smoke tests rather than DOM screenshots. |
| HttpOnly token storage | High security improvement | Tokens remain in browser `localStorage`. Refresh lifecycle works, but XSS would still expose tokens. |

## 4. Route Audit Table

Frontend route source: `apps/frontend/src/routes.tsx`.

HTTP route check target: `http://127.0.0.1:5174`.

All configured routes returned HTTP 200 from Vite after starting the corrected dev server. Protected routes still require login in the browser at runtime.

| Route | Status | Loads Successfully | API Errors | Notes |
| --- | --- | --- | --- | --- |
| `/login` | Working | Yes | None in HTTP check | Staff login page. |
| `/portal/login` | Working | Yes | None in HTTP check | Victim portal login page. |
| `/portal` | Working | Yes | None in HTTP check | Redirects to portal dashboard in SPA. |
| `/portal/dashboard` | Working | Yes | Portal API smoke passed | Requires portal token. |
| `/portal/appointments` | Working | Yes | Portal API smoke passed | Requires portal token. |
| `/portal/documents` | Working | Yes | Portal API smoke passed | Requires portal token. |
| `/portal/missing-persons` | Working | Yes | Portal missing-person API smoke passed | Requires portal token. |
| `/portal/notifications` | Working | Yes | Portal API smoke passed | Requires portal token. |
| `/` | Working | Yes | None in HTTP check | Redirects to dashboard after auth. |
| `/dashboard` | Working after fix | Yes | Analytics overview smoke passed | Now uses live analytics. |
| `/cases` | Working | Yes | Cases API smoke passed | Case list. |
| `/cases/new` | Working | Yes | Intake APIs exist | Form not visually submitted in browser. |
| `/cases/:caseId` | Working | Yes | Workspace API smoke passed | Demo ID `CASE-2026-900001` verified by API. |
| `/crime-scenes` | Working | Yes | Crime scene API smoke passed | Session list. |
| `/crime-scenes/:id` | Working | Yes | Endpoint exists | Specific demo ID must be selected from list. |
| `/evidence` | Working | Yes | Evidence API smoke passed | Evidence list. |
| `/evidence/new` | Working | Yes | Create endpoint exists | Form not visually submitted in browser. |
| `/evidence/:evidenceId` | Working | Yes | `EV-900001` API smoke passed | Evidence detail. |
| `/reports` | Working | Yes | Reports API smoke passed | Reports dashboard. |
| `/reports/generate` | Working | Yes | Generate endpoint exists | Form not visually submitted in browser. |
| `/reports/court-package` | Working | Yes | Court package endpoint exists | Form not visually submitted in browser. |
| `/reports/:id` | Working | Yes | Endpoint exists | Specific demo report ID must be selected from reports list. |
| `/analytics` | Working after seed fix | Yes | Analytics APIs smoke passed | Previous seeded overview mismatch fixed. |
| `/intelligence` | Working | Yes | Intelligence APIs smoke passed | Dashboard and graph views. |
| `/intelligence/public` | Working | Yes | Public intelligence API smoke passed | Search page. |
| `/intelligence/public/reports/:reportId` | Working | Yes | Endpoint exists | Specific report ID must be selected from public search results. |
| `/intelligence/public/:id` | Working | Yes | Endpoint exists | Specific search ID required. |
| `/intelligence/public/:id/resolution` | Working | Yes | Endpoint exists | Specific search ID required. |
| `/intelligence/entities/:entityId` | Working | Yes | Endpoint exists | Specific entity ID required. |
| `/missing-persons` | Working | Yes | Missing-person API smoke passed | Dashboard. |
| `/missing-persons/:id` | Working | Yes | Endpoint exists | Specific missing-person ID required. |
| `/missing-persons/:id/leads` | Working | Yes | Endpoint exists | Specific missing-person ID required. |
| `/missing-persons/:id/sightings` | Working | Yes | Endpoint exists | List/map-style view. |
| `/portal-management` | Working | Yes | Portal management endpoints exist | Requires staff auth. |
| `/security/login-history` | Working | Yes | Login history API smoke passed | Staff auth. |
| `/security/sessions` | Working | Yes | Active sessions API smoke passed | Staff auth. |

## 5. API Audit Table

Backend route source: `apps/backend/src/routes.ts` and module route files.

Total route declarations in `*.routes.ts`: 109.

| API Group | Endpoints | Auth | Validation | Smoke Result |
| --- | --- | --- | --- | --- |
| Health | `GET /api/v1/health` | Public | Not required | OK |
| Auth | `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me`, `GET /auth/login-history`, `GET /auth/sessions`, `DELETE /auth/sessions/:sessionId`, `POST /auth/sessions/logout-all` | Login public; others token-auth or validated refresh token | Zod for login/refresh/logout; auth middleware for protected routes | Login, refresh, logout, login history, sessions OK |
| Users | `GET /users/assignable` | Staff auth + `USERS_READ` | Route-level auth | Exists; used by case intake |
| Cases intake/workspace | `GET /cases`, `POST /cases`, `PATCH /cases/:caseId`, `GET /cases/:caseId/workspace`, `POST /cases/intake/duplicates`, `POST /cases/intake/similar` | Staff auth + case permissions | Zod schemas | Cases and workspace OK |
| Case people | `GET/POST/PATCH /cases/:caseId/suspects`, `witnesses`, `victims` | Staff auth + case permissions | Zod schemas | Exists; demo data present |
| Notes/tasks | `GET/POST/PATCH /cases/:caseId/notes`, `GET/POST/PATCH /cases/:caseId/tasks` | Staff auth + case/timeline permissions | Zod schemas | Exists; demo data present |
| FIR/attachments/timeline/audit | `POST /cases/:caseId/fir`, `GET/POST /cases/:caseId/attachments`, `POST/GET /cases/:caseId/timeline`, `GET /cases/:caseId/timeline/export`, `GET /cases/:caseId/audit-logs` | Staff auth + case/timeline permissions | Zod schemas and secure upload middleware | Workspace/timeline data verified; upload forms not browser-submitted |
| Evidence | `GET /evidence`, `POST /evidence`, `GET /evidence/case/:caseId`, `GET/PATCH /evidence/:evidenceId`, `POST /evidence/:evidenceId/upload`, `POST /evidence/:evidenceId/transfers` | Staff auth + case permissions | Zod schemas and secure upload middleware | List and detail OK |
| Crime scenes | `GET/POST /crime-scenes`, `GET/POST /crime-scenes/sync-queue`, convert-to-evidence routes, `GET/PATCH/complete /crime-scenes/:id`, checklist item update, photo upload, voice-note upload | Staff auth + case permissions | Zod schemas and secure upload middleware | List OK; demo data present |
| Reports | `GET/POST /reports`, `POST /reports/court-package`, `GET /reports/:id`, `POST /reports/:id/exports` | Staff auth + case permissions | Zod schemas | List OK; demo exports present |
| Analytics | `GET /analytics/overview`, `cases`, `officers`, `investigations`, `crime`, `POST /analytics/refresh` | Staff auth + case permissions | Auth/permission guarded | All GET endpoints OK |
| Intelligence | `POST /intelligence/cases/:caseId/build`, `GET /similar`, `links`, `graph`, `recommendations`, `GET /intelligence/entities`, `GET /intelligence/entities/:entityId` | Staff auth + `INTELLIGENCE_READ` | Zod schemas | Similar, links, graph OK |
| Public intelligence | `GET/POST /intelligence/public`, `PATCH /results/:resultId/review`, `GET/POST /reports`, `POST /reports/:reportId/attach`, `GET /:id` | Staff auth + `INTELLIGENCE_READ` | Zod schemas | List OK; demo data present |
| Portal user | `POST /portal/login`, `GET /portal/me`, `appointments`, `document-requests`, `POST /document-requests/:id/upload`, `GET/POST notifications`, `POST /portal/contact` | Portal bearer token after login | Zod schemas and secure upload middleware | Login, dashboard, appointments, documents, notifications, contact OK |
| Portal management | `GET /portal/manage/cases/:caseId/users`, `POST /manage/access`, `PATCH /manage/users/:id/revoke`, `POST /manage/appointments`, `POST /manage/document-requests`, `POST /manage/notices` | Staff auth + case permissions | Zod schemas | Exists; staff route reachable |
| Missing persons | `GET/POST /missing-persons`, `GET /case/:caseId`, `GET/PATCH /:id`, `POST/PATCH /:id/leads`, `POST /:id/leads/:leadId/evidence`, `POST /:id/sightings` | Staff auth + case permissions | Zod schemas and secure upload middleware | List OK; demo data present |
| Missing-person portal | `GET /missing-persons/portal`, `POST /portal/:id/leads`, `POST /portal/:id/sightings` | Portal bearer token | Zod schemas | Portal list OK |

## 6. Security Findings

| Finding | Severity | Status |
| --- | --- | --- |
| Refresh token lifecycle | Medium | Backend rotation, revocation, logout, reuse detection exist. Frontend now calls refresh and logout. |
| Token storage in `localStorage` | High | Still present. Move access and refresh tokens to HttpOnly Secure SameSite cookies before production. |
| Case-level authorization | High | `CaseAccessService` exists and is applied across major case-scoped services. API smoke tests used assigned officer data. |
| Upload validation | High | Secure upload middleware and MIME/magic-byte policies exist. File upload forms were not browser-submitted in this audit. |
| Public intelligence controls | Medium | Module stores reviewed/approved findings and does not implement autonomous crawling. |
| Portal token visibility | Medium | Portal access tokens are displayed for investigator workflow. Limit visibility/audit access in production. |
| Android networking | Medium | Shared API base URL now handles Capacitor emulator fallback. Physical devices still require `VITE_API_BASE_URL` to a LAN or deployed backend. |

## 7. Database Findings

| Item | Finding |
| --- | --- |
| Total Prisma models | 49 |
| Schema validation | `npx prisma validate` passed with a valid `DATABASE_URL`. |
| Fresh migration status | Fixed. Clean `veritra_audit` database applied all 12 migrations successfully. |
| Existing local `veritra` database | Has a failed old Phase 1 migration record and remains blocked until reset or resolved. The clean audit DB verifies the repository migration chain is now valid. |
| Demo seed | `npm run seed:demo` succeeded against `veritra_audit`. |
| Foreign keys | Demo seed executed without FK failures. |
| Enum compatibility | Baseline migration fixed missing Phase 0 enum/table issue. |
| Loose SQL file | `apps/backend/prisma/migrations/migration_intelligence_hub.sql` is not a Prisma migration directory. It is ignored by Prisma and should be archived or removed in a cleanup pass. |

## 8. UI Findings

| Finding | Status |
| --- | --- |
| Main staff routes served by Vite | All configured routes returned HTTP 200 on corrected dev server `127.0.0.1:5174`. |
| Mobile navigation | Fixed. Main app now has a mobile header and collapsible menu. |
| Dashboard data | Fixed. Dashboard now uses analytics overview. |
| Loading/error states | Present in several major pages and added to Dashboard. Some mutation forms still use minimal success/error feedback. |
| Browser visual QA | Not completed because in-app browser runtime failed to initialize with `windows sandbox failed: spawn setup refresh`. |
| Citizen flows | Missing. Officer-authenticated intake and authorized victim portal exist, but public citizen complaint/missing-person filing does not. |

## 9. Demo Readiness Score

Score: 88/100

Strengths:

- Demo seed now runs cleanly.
- Staff users and portal token work.
- Three demo cases cover vehicle theft, linked vehicle theft, and missing person.
- Every major module has seeded data.
- Representative APIs for all modules returned successfully.

Remaining demo risks:

- Existing local `veritra` database is migration-blocked; use a clean DB or reset/resolve it.
- Browser-level visual clicks/forms were not completed because browser automation could not start in this environment.
- Some dynamic detail routes require selecting real generated UUID IDs from list pages rather than using placeholder IDs.

Demo credentials:

| Role | Username | Password |
| --- | --- | --- |
| Admin | `admin.demo@veritra.local` | `Demo@12345` |
| SHO | `sho.demo@veritra.local` | `Demo@12345` |
| Investigating Officer | `io.demo@veritra.local` | `Demo@12345` |
| Crime Scene Officer | `cso.demo@veritra.local` | `Demo@12345` |
| Victim portal | `family.demo@veritra.local` | Token: `PORTAL-DEMO-RIYA-2026-ACCESS` |

Demo case IDs:

- `CASE-2026-900001`
- `CASE-2026-900002`
- `CASE-2026-900003`

## 10. Production Readiness Score

Score: 76/100

| Area | Score | Rationale |
| --- | --- | --- |
| Backend | 82/100 | Modular services, validation, audit/timeline services, and auth are in place. Needs broader automated endpoint tests and stronger write-permission separation for some intelligence mutations. |
| Frontend | 74/100 | Builds successfully, route code splitting exists, mobile navigation fixed. Needs full browser E2E coverage and stronger form-level error UX. |
| Database | 80/100 | Schema validates and clean migration chain now works. Existing local DB requires manual recovery; loose SQL file should be cleaned up. |
| Security | 70/100 | RBAC, case access, upload validation, refresh token lifecycle exist. Token storage should move out of `localStorage` before production. |
| Maintainability | 78/100 | Clear module boundaries and repository/service pattern. Some duplicate portal-auth logic remains. |
| Scalability | 72/100 | Cached analytics snapshots exist; upload storage abstraction exists. Needs production storage backend, background jobs, and pagination consistency review under volume. |

## Verification Commands Run

```powershell
npm run lint
npm run build -w apps/frontend
$env:DATABASE_URL='postgresql://postgres:postgres@localhost:5432/veritra_audit?schema=public'; npx prisma migrate deploy
$env:DATABASE_URL='postgresql://postgres:postgres@localhost:5432/veritra_audit?schema=public'; npx prisma migrate status
$env:DATABASE_URL='postgresql://postgres:postgres@localhost:5432/veritra_audit?schema=public'; npm run seed:demo
npx tsc --noEmit --module NodeNext --moduleResolution NodeNext --target ES2022 --esModuleInterop --skipLibCheck --strict --types node prisma/seed-demo.ts
```

Representative live API smoke tests passed for:

- Staff login
- Refresh token
- Logout
- Cases
- Case workspace
- Evidence list/detail
- Crime scenes
- Reports
- Analytics overview/cases/officers/investigations/crime
- Intelligence similar/links/graph/public
- Missing persons
- Portal login/dashboard/appointments/documents/notifications/contact
- Login history
- Active sessions

