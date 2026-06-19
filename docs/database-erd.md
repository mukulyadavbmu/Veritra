# Database Design

## ERD

```mermaid
erDiagram
  roles ||--o{ users : grants
  users ||--o{ cases : creates
  cases ||--o{ case_assignments : has
  users ||--o{ case_assignments : assigned
  cases ||--o{ timeline_events : records
  cases ||--o{ suspects : has
  cases ||--o{ witnesses : has
  cases ||--o{ victims : has
  cases ||--o{ case_notes : has
  cases ||--o{ tasks : has
  users ||--o{ timeline_events : acts
  users ||--o{ case_notes : writes
  users ||--o{ tasks : creates
  users ||--o{ tasks : assigned
  users ||--o{ audit_logs : performs
  cases ||--o{ audit_logs : anchors

  roles {
    uuid id PK
    RoleCode code UK
    string name
    string description
    string_array permissions
    datetime created_at
    datetime updated_at
  }

  users {
    uuid id PK
    string email UK
    string password_hash
    string full_name
    string badge_number UK
    string phone
    boolean is_active
    uuid role_id FK
    datetime created_at
    datetime updated_at
  }

  cases {
    uuid id PK
    string case_id UK
    string title
    CaseStatus status
    CasePriority priority
    string crime_type
    json location
    uuid created_by_id FK
    datetime created_at
    datetime updated_at
  }

  case_assignments {
    uuid id PK
    uuid case_id FK
    uuid user_id FK
    string role_on_case
    AssignmentStatus status
    datetime assigned_at
    datetime released_at
  }

  timeline_events {
    uuid id PK
    uuid case_id FK
    TimelineEventType event_type
    string title
    string description
    uuid actor_id FK
    datetime occurred_at
    json metadata
    datetime created_at
  }

  audit_logs {
    uuid id PK
    AuditActionType action_type
    uuid user_id FK
    uuid case_id FK
    string target_entity
    string target_id
    string ip_address
    string user_agent
    json metadata
    datetime created_at
  }
```

## Case ID Strategy

Case IDs are public identifiers and must remain stable:

```text
CASE-YYYY-NNNNNN
```

Implementation rule:

- Use the database UUID as the primary key.
- Use `case_id` as the public immutable identifier.
- Generate the yearly sequence inside a transaction.
- Enforce uniqueness with a database unique constraint.

Phase 0 includes the `buildCaseId(year, sequence)` utility. The transactional sequence allocator belongs in Phase 1 when case creation is implemented.

## Required Tables

The Prisma schema defines:

- `users`
- `roles`
- `cases`
- `case_assignments`
- `audit_logs`
- `timeline_events`

## Location Metadata

`cases.location` is JSON to support structured fields without forcing premature GIS design:

```json
{
  "address": "Station Road",
  "city": "Mumbai",
  "state": "Maharashtra",
  "coordinates": {
    "lat": 19.076,
    "lng": 72.8777
  }
}
```
