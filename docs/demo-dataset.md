# Veritra Demo Dataset

This dataset creates a full demonstration environment for Veritra across case management, FIR intake, evidence, crime scene operations, reports, intelligence, analytics, public intelligence, missing persons, and victim portal workflows.

## Seed Command

From the repository root:

```bash
npm run seed:demo
```

The seed is rerunnable. It recreates only the reserved demo cases:

- `CASE-2026-900001`
- `CASE-2026-900002`
- `CASE-2026-900003`

## Demo Users

All staff demo users use the same password:

```text
Demo@12345
```

| Role | Username |
| --- | --- |
| Admin | `admin.demo@veritra.local` |
| SHO | `sho.demo@veritra.local` |
| Investigating Officer | `io.demo@veritra.local` |
| Crime Scene Officer | `cso.demo@veritra.local` |

## Victim Portal User

| Field | Value |
| --- | --- |
| Portal email | `family.demo@veritra.local` |
| Portal access token | `PORTAL-DEMO-RIYA-2026-ACCESS` |
| Linked case | `CASE-2026-900003` |

## Demo Cases

### Case 1: Vehicle Theft

| Field | Value |
| --- | --- |
| Case ID | `CASE-2026-900001` |
| FIR | `FIR-2026-900001` |
| Title | Vehicle theft at Connaught Place parking |
| Status | `EVIDENCE_COLLECTION_ONGOING` |
| Priority | `HIGH` |
| Linked evidence | `EV-900001`, `EV-900002` |

### Case 2: Vehicle Theft Linked Case

| Field | Value |
| --- | --- |
| Case ID | `CASE-2026-900002` |
| FIR | `FIR-2026-900002` |
| Title | Vehicle theft near Karol Bagh market |
| Status | `SUSPECT_IDENTIFIED` |
| Priority | `HIGH` |
| Linked evidence | `EV-900003` |

This case is linked to `CASE-2026-900001` through the similarity index and entity graph.

### Case 3: Missing Person

| Field | Value |
| --- | --- |
| Case ID | `CASE-2026-900003` |
| FIR | `FIR-2026-900003` |
| Title | Missing person report for Riya Malhotra |
| Status | `UNDER_INVESTIGATION` |
| Priority | `CRITICAL` |
| Linked evidence | `EV-900004`, `EV-900005` |

## Expected Demo Workflow

1. Log in as `io.demo@veritra.local`.
2. Open the case list and inspect the three demo cases.
3. Open `CASE-2026-900001` and review Overview, Timeline, Suspects, Witnesses, Victims, Notes, Tasks, Evidence, Verification, Reports, Analytics, and Public Intelligence.
4. Open the Evidence detail for `EV-900001` and verify hash, QR code, barcode, metadata, and chain of custody.
5. Open `CASE-2026-900002` and review the linked vehicle theft similarity relationship.
6. Open Intelligence and inspect entity links between the vehicle theft cases.
7. Open `CASE-2026-900003` and review Missing Person data, leads, sightings, victim portal activity, appointments, notifications, and document requests.
8. Log in as `cso.demo@veritra.local` and open Crime Scene Sessions to demonstrate completed checklist, photo, and voice note records.
9. Log in as `sho.demo@veritra.local` and review audit logs, report exports, and approved public intelligence findings.
10. Open Analytics to view seeded overview, case, officer, investigation, and crime metrics.
11. Use the victim portal token `PORTAL-DEMO-RIYA-2026-ACCESS` to demonstrate the family-facing case status, notices, appointment, and uploaded document request.

## Seeded Coverage

- Roles and staff demo users
- Three realistic cases
- FIR records and FIR document attachments
- Case assignments
- Suspects, witnesses, and victims
- Notes and tasks
- Evidence records, files, SHA256 hashes, QR codes, barcodes, metadata, and custody transfer
- Crime scene sessions, checklists, photos, and voice notes
- Reports and PDF/JSON export records
- Missing person record, leads, and sightings
- Victim portal user, token, notifications, appointment, and document request
- Case similarity records
- Intelligence entities, entity links, graph snapshots, and investigation recommendation
- Public intelligence search, approved result, attached report, risk indicators, and audit/timeline events
- Analytics snapshots and analytics job
- Login history entries

## Notes

The demo files referenced by storage paths are metadata records for demonstration. The seed does not write binary files into the upload directory.
