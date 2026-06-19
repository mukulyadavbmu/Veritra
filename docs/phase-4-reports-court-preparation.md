# Phase 4 Reports and Court Preparation

Phase 4 implements only Module 10: Reports and Court Preparation.

## Report Types

- `CASE_SUMMARY`
- `EVIDENCE_REPORT`
- `TIMELINE_REPORT`
- `WITNESS_REPORT`
- `OFFICER_ACTIVITY_REPORT`
- `INVESTIGATION_REPORT`
- `COURT_SUBMISSION_PACKAGE`

## Versioning

Every generation creates a new `reports` row with the next version for `(caseId, reportType)`.

Generation writes:

- Timeline event: `REPORT_GENERATED`
- Audit event: `REPORT_GENERATED`

Court package generation writes:

- Timeline event: `COURT_PACKAGE_GENERATED`
- Audit event: `COURT_PACKAGE_GENERATED`

## Exports

Exports create `report_exports` rows and write files through the report exporter abstraction.

Supported formats:

- `JSON`
- `PDF`

Implemented exporters:

- `JsonExporter`
- `PdfExporter`

Export writes:

- Timeline event: `REPORT_EXPORTED`
- Audit event: `REPORT_EXPORTED`

## Court Submission Package

The court package combines:

- Investigation Report
- Evidence Report
- Witness Report
- Timeline Report

## Explicit Exclusions

- Analytics
- Intelligence Hub
- Case Similarity Search
- Entity Link Graph
- Public-Source Intelligence Assistant
- Victim Portal
- Missing Person Module
