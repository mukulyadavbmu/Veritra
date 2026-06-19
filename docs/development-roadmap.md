# Development Roadmap

## Phase 0: Foundation and Architecture

Status: implemented as repository scaffold.

Deliverables:

- Scalable frontend/backend architecture
- Express API foundation
- Prisma database schema
- JWT authentication foundation
- Refresh token endpoint contract
- RBAC and permission model
- Repository and service layer structure
- Validation and error-handling layer
- Logging foundation
- Dashboard shell
- Case workspace shell
- Architecture and security documentation

## Phase 1: Foundation Product Features

Status: implemented as Core Case Management MVP.

- Complaint/FIR-style case intake
- Transactional Case ID sequence allocation
- Officer assignment
- Investigation workspace tabs
- Suspects, witnesses, victims
- Notes
- Tasks and task completion
- Automatic timeline generation
- Audit entries for Phase 1 actions

## Deferred Case Workflow Expansion

- FIR intake
- Notes
- Tasks
- Officer assignment workflow
- Case status transitions

## Phase 2: Evidence Management System

Status: implemented.

- Evidence Vault
- Digital evidence file uploads
- Local filesystem storage provider
- SHA256 hash generation
- Hash verification output
- Duplicate hash detection
- File metadata capture
- Chain of custody transfers
- Evidence timeline automation
- Evidence audit automation

Explicitly not included:

- Crime Scene Mobile App
- Victim Portal
- Intelligence Hub beyond Evidence Source Verifier
- Analytics
- Reports
- Missing Person Module
- Entity Graph
- Case Similarity Search
- Public-Source Intelligence Assistant

## Phase 3: Crime Scene Mobile Operations

Status: implemented.

- Crime scene sessions
- Checklist templates and checklist item completion
- Photo attachments
- Voice note attachments
- Session notes and completion
- Offline sync queue API contract
- Scene media and observation conversion into Evidence records
- Timeline and audit automation

Explicitly not included:

- Victim Portal
- Intelligence Hub
- Case Similarity Search
- Entity Link Graph
- Public-Source Intelligence Assistant
- Reports
- Analytics
- Missing Person Module
- Actual mobile synchronization engine

## Phase 4: Reports and Court Preparation

Status: implemented.

- Report generation
- Report versioning
- Case summary report
- Evidence report
- Timeline report
- Witness report
- Officer activity report
- Investigation report
- Court submission package
- JSON exporter
- PDF exporter
- Report timeline and audit automation

Explicitly not included:

- Analytics
- Intelligence Hub
- Case Similarity Search
- Entity Link Graph
- Public-Source Intelligence Assistant
- Victim Portal
- Missing Person Module

## Phase 6: Analytics Dashboard

Status: implemented.

- Analytics snapshots
- Analytics job execution contract
- Case analytics
- Officer analytics
- Investigation analytics
- Crime analytics
- Overview dashboard metrics
- Recharts-based dashboard visualizations
- Case workspace analytics tab

Explicitly not included:

- Victim Portal
- Public-Source Intelligence Assistant
- Missing Person Module
- Future features

## Phase 7: Victim/Witness Portal

Status: implemented.

- Portal users
- Portal access tokens
- Public case status visibility
- Appointments
- Notifications
- Document requests
- Requested document uploads into Evidence records
- Investigator portal management page
- Portal timeline and audit automation

Explicitly not included:

- Public-Source Intelligence Assistant
- Missing Person Module
- Future modules

## Phase 8: Missing Person Intelligence Module

Status: implemented.

- Missing person registration
- Leads
- Sightings
- Status tracking
- Evidence-backed lead attachments
- Victim/Witness Portal family submissions
- Missing person intelligence entity links
- Missing person analytics counts
- Case workspace missing person tab

Explicitly not included:

- Public-Source Intelligence Assistant
- Future modules

## Legacy PRD Backlog: Evidence Enhancements

- Evidence upload
- Metadata
- QR/barcode generation
- Chain of custody
- Hash verification

## Legacy PRD Backlog: Mobile Enhancements

- Scene checklist
- Photo capture
- GPS tagging
- Offline queue
- Sync on reconnect

## Future: Victim/Witness Portal

- Case status view
- Document upload
- Appointment scheduling
- Notifications

## Future: Intelligence Hub

- Similarity search
- Interlinked case detection
- Entity graph
- Evidence source verification
- Public-source intelligence assistant

## Future: Reporting and Analytics Enhancements

- Case reports
- Court preparation PDFs
- Charts
- Workload dashboard

## Future: Hardening

- Audit review tools
- Security review
- Backup and restore plan
- Error monitoring
- Deployment readiness
