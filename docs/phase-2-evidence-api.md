# Phase 2 Evidence API

Phase 2 implements only:

- Evidence Vault
- Digital Evidence Collection
- Evidence Source Verifier

## Evidence IDs

Evidence records use:

```text
EV-XXXXXX
```

IDs are allocated transactionally through `evidence_sequences`.

## Create Evidence

`POST /api/v1/evidence`

Creates an evidence record and writes:

- Timeline event: `EVIDENCE_CREATED`
- Audit event: `EVIDENCE_CREATED`

## Upload Evidence File

`POST /api/v1/evidence/:evidenceId/files`

Content type: `multipart/form-data`

Field:

- `file`

Supported uploads include images, video, audio, PDFs, and documents.

On upload the service:

- Stores file metadata
- Saves the file through `StorageProvider`
- Generates a SHA256 hash
- Stores hash record
- Detects duplicate hashes
- Writes timeline events: `EVIDENCE_UPLOADED`, `HASH_VERIFIED`, and optionally `DUPLICATE_DETECTED`
- Writes audit events: `HASH_VERIFIED` and optionally `DUPLICATE_DETECTED`

Verification output:

```json
{
  "verified": true,
  "duplicateFound": false,
  "metadataAvailable": true,
  "integrityStatus": "VERIFIED",
  "authenticityStatus": "ORIGINAL",
  "hashValue": "sha256..."
}
```

## Transfer Custody

`POST /api/v1/evidence/:evidenceId/transfers`

Tracks:

- From officer
- To officer
- Timestamp
- Reason
- Notes

Every transfer updates current holder and writes:

- Timeline event: `EVIDENCE_TRANSFERRED`
- Audit event: `EVIDENCE_TRANSFERRED`

## Storage Provider

The backend defines a `StorageProvider` abstraction and currently implements `LocalStorageProvider`.

This keeps the upload service compatible with future S3-compatible storage without changing controllers.
