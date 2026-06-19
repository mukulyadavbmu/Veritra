# Phase 1 API

Phase 1 implements the Core Case Management MVP only.

## Case Intake

`POST /api/v1/cases`

Creates a case, transactionally allocates `CASE-YYYY-NNNNNN`, assigns officers, writes `CASE_CREATED` timeline event, writes `CASE_CREATED` audit log.

Required body:

```json
{
  "title": "Robbery at market",
  "description": "Initial complaint details",
  "crimeType": "Robbery",
  "priority": "HIGH",
  "status": "OPEN",
  "location": {
    "address": "Main Market",
    "city": "Mumbai",
    "state": "Maharashtra"
  },
  "assignedOfficerIds": []
}
```

## Workspace Actions

Nested endpoints under `/api/v1/cases/:caseId` manage:

- `suspects`
- `witnesses`
- `victims`
- `notes`
- `tasks`

Automatic timeline events:

- `CASE_CREATED`
- `STATUS_CHANGED`
- `OFFICER_ASSIGNED`
- `SUSPECT_ADDED`
- `WITNESS_ADDED`
- `VICTIM_ADDED`
- `NOTE_ADDED`
- `TASK_CREATED`
- `TASK_COMPLETED`

Automatic audit entries:

- `CASE_CREATED`
- `CASE_UPDATED`
- `OFFICER_ASSIGNED`
- `SUSPECT_ADDED`
- `WITNESS_ADDED`
- `VICTIM_ADDED`
- `NOTE_ADDED`
- `TASK_CREATED`
- `TASK_COMPLETED`
