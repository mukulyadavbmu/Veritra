# Phase 8 Missing Person Intelligence Module

Phase 8 implements only Module 9: Missing Person Module.

## Scope

Implemented capabilities:

- Register missing persons and link them to existing cases
- Track missing person status
- Record leads
- Record sightings with latitude and longitude
- Attach lead files through Evidence Vault records
- Family portal lead and sighting submissions
- Missing person entity linking into the Intelligence graph data
- Missing person analytics counts

## Database Models

- `missing_persons`
- `missing_person_leads`
- `missing_person_sightings`

Lead attachments create `Evidence` and `EvidenceFile` records, then link the resulting file to `missing_person_leads.evidenceFileId`.

## Backend Endpoints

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

Officer endpoints use normal JWT/RBAC. Portal endpoints use victim/witness portal access tokens.

## Timeline Events

- `MISSING_PERSON_REGISTERED`
- `LEAD_SUBMITTED`
- `SIGHTING_REPORTED`
- `MISSING_PERSON_LOCATED`

## Audit Events

- `MISSING_PERSON_REGISTERED`
- `LEAD_SUBMITTED`
- `SIGHTING_REPORTED`
- `MISSING_PERSON_LOCATED`

## Frontend

Implemented pages:

- Missing Persons Dashboard
- Missing Person Detail Page
- Lead Management Page
- Sighting Map View
- Family Submission Page in the portal
- Case Workspace Missing Person tab

## Explicit Exclusions

- Public-Source Intelligence Assistant
- Future modules
