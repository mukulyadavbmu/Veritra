# Phase 3 Crime Scene Mobile Operations

Phase 3 implements only Module 6: Crime Scene Mobile App foundations.

## Included

- Crime scene sessions
- Checklist templates for Murder, Theft, Assault, Missing Person, and Fraud
- Session checklist item completion
- Session notes
- Photo attachment
- Voice note attachment
- Session completion
- Offline sync queue API contract
- Conversion of photos, voice notes, and observations into Evidence records
- Timeline and audit automation

## Excluded

- Victim Portal
- Intelligence Hub
- Case Similarity Search
- Entity Link Graph
- Public-Source Intelligence Assistant
- Reports
- Analytics
- Missing Person Module beyond checklist template support
- Actual mobile synchronization engine

## Timeline Events

- `CRIME_SCENE_STARTED`
- `CHECKLIST_COMPLETED`
- `PHOTO_CAPTURED`
- `VOICE_NOTE_RECORDED`
- `CRIME_SCENE_COMPLETED`

Matching audit actions are written for the same operational events.

## Offline Architecture

`sync_queue` stores future offline-first synchronization work:

- `userId`
- `actionType`
- `payload`
- `status`
- `createdAt`

Statuses:

- `PENDING`
- `SYNCED`
- `FAILED`

The current implementation provides API contracts and persistence only. It does not implement a background mobile sync engine.

## Evidence Integration

Officers can convert:

- Photos
- Voice notes
- Session observations

into Evidence Vault records. Converted media records retain links to the created evidence record.
