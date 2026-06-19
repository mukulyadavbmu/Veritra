# Veritra PRD Gap Closure - High Priority

This sprint closes the remaining high-value approved PRD scope without adding native mobile apps, facial recognition, CCTV matching, autonomous crawling, scraping, or new modules.

## Complaint/FIR Intake

- Added `fir_records` with independent `FIR-YYYY-NNNNNN` numbering through `fir_sequences`.
- Added complainant details on cases: name, phone, and address.
- Added intake duplicate detection using complainant phone, address similarity, title similarity, and description similarity.
- Added similar previous case suggestions using the existing case similarity scoring engine.
- Added latitude/longitude support in location JSON and a frontend coordinate picker.
- FIR document uploads are stored as Evidence Vault document/image/video/audio records with file metadata and SHA256 verification.

## Investigation Workspace

- Added `case_attachments` for workspace-level PDF, image, and document uploads.
- Expanded `CaseStatus` with the approved investigation workflow statuses.
- FIR registration automatically moves the case to `FIR_REGISTERED` and creates timeline/audit activity.

## Timeline Builder

- Added manual timeline entries with `MANUAL_ENTRY`.
- Added timeline search in the case workspace.
- Added timeline export endpoints for JSON and PDF.

## Evidence Vault / Digital Evidence

- Evidence records now receive generated QR and barcode SVG payloads on creation.
- Evidence file uploads now store metadata JSON.
- Metadata extraction covers image dimensions, PDF page counts, WAV/MP3 duration estimates, and MP4 duration when available.

## Public Intelligence

- Approved public intelligence findings now create `IntelligenceEntity` and `EntityLink` records.
- Public intelligence reports include risk indicators: `LOW`, `MEDIUM`, or `HIGH`.
- Risk factors include multiple aliases, multiple linked cases, and multiple public references.

## Analytics

- Overview and case analytics include pending, overdue, and completed task metrics.
- Officer analytics include pending tasks, overdue tasks, evidence reviews, and workload metrics.
- Workload metrics include cases per officer, tasks per officer, and evidence reviews per officer.

## Security

- Added `login_history` for successful and failed login attempts.
- Added Active Sessions API and UI backed by refresh tokens.
- Users can revoke one session or log out all devices.

## API Additions

- `POST /api/v1/cases/intake/duplicates`
- `POST /api/v1/cases/intake/similar`
- `POST /api/v1/cases/:caseId/fir`
- `GET /api/v1/cases/:caseId/attachments`
- `POST /api/v1/cases/:caseId/attachments`
- `POST /api/v1/cases/:caseId/timeline`
- `GET /api/v1/cases/:caseId/timeline/export?format=JSON|PDF`
- `GET /api/v1/auth/login-history`
- `GET /api/v1/auth/sessions`
- `DELETE /api/v1/auth/sessions/:sessionId`
- `POST /api/v1/auth/sessions/logout-all`
