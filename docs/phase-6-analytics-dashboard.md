# Phase 6 Analytics Dashboard

Phase 6 implements only Module 11: Analytics Dashboard.

## Scope

Implemented analytics areas:

- Case Analytics
- Officer Analytics
- Investigation Analytics
- Crime Analytics

The backend calculates metrics from existing Veritra operational data and stores each generated result as an `analytics_snapshots` row.

## Database Models

### `analytics_snapshots`

Stores generated analytics payloads by area.

- `id`
- `area`
- `metrics`
- `generatedAt`
- `createdAt`

### `analytics_jobs`

Defines the future job execution contract for scheduled analytics refreshes.

- `id`
- `area`
- `status`
- `startedAt`
- `completedAt`
- `error`
- `metadata`
- `createdAt`
- `updatedAt`

## Backend Endpoints

```text
GET /api/v1/analytics/overview
GET /api/v1/analytics/cases
GET /api/v1/analytics/officers
GET /api/v1/analytics/investigations
GET /api/v1/analytics/crime
```

All endpoints require JWT authentication and the case-read permission.

## Metrics

### Overview

- Active cases
- Closed cases
- Pending cases
- Evidence count
- Report count
- Officer count
- Intelligence statistics counts from existing Phase 5 data

### Cases

- Active cases
- Closed cases
- Pending cases
- Average closure time
- Cases by crime type
- Cases by priority

### Officers

- Cases assigned
- Cases closed
- Tasks completed
- Evidence added
- Timeline activity count

### Investigations

- Average investigation duration
- Average evidence per case
- Similar case density
- Linked entity counts
- Report generation counts
- Intelligence statistics counts from existing Phase 5 data

### Crime

- Crime type distribution
- Monthly crime trends
- Geographic distribution
- Priority distribution

## Frontend

The frontend adds:

- Analytics dashboard page at `/analytics`
- Sidebar Analytics navigation link
- KPI cards
- Officer performance table
- Trend charts
- Distribution charts
- Case workspace Analytics tab with case-local counts

## Explicit Exclusions

- Victim Portal
- Public-Source Intelligence Assistant
- Missing Person Module
- New Intelligence Hub features
- Future modules
