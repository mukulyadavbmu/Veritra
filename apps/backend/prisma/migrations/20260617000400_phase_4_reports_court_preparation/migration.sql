ALTER TYPE "TimelineEventType" ADD VALUE IF NOT EXISTS 'REPORT_GENERATED';
ALTER TYPE "TimelineEventType" ADD VALUE IF NOT EXISTS 'REPORT_EXPORTED';
ALTER TYPE "TimelineEventType" ADD VALUE IF NOT EXISTS 'COURT_PACKAGE_GENERATED';

ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'REPORT_GENERATED';
ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'REPORT_EXPORTED';
ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'COURT_PACKAGE_GENERATED';

CREATE TYPE "ReportType" AS ENUM (
  'CASE_SUMMARY',
  'EVIDENCE_REPORT',
  'TIMELINE_REPORT',
  'WITNESS_REPORT',
  'OFFICER_ACTIVITY_REPORT',
  'INVESTIGATION_REPORT',
  'COURT_SUBMISSION_PACKAGE'
);

CREATE TYPE "ReportStatus" AS ENUM ('GENERATED', 'EXPORTED', 'ARCHIVED');
CREATE TYPE "ReportExportFormat" AS ENUM ('PDF', 'JSON');

CREATE TABLE "reports" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "case_id" UUID NOT NULL,
  "report_type" "ReportType" NOT NULL,
  "generated_by" UUID NOT NULL,
  "generated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "status" "ReportStatus" NOT NULL DEFAULT 'GENERATED',
  "content_json" JSONB NOT NULL,
  "version" INTEGER NOT NULL,
  CONSTRAINT "reports_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "report_exports" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "report_id" UUID NOT NULL,
  "format" "ReportExportFormat" NOT NULL,
  "storage_path" TEXT NOT NULL,
  "exported_by" UUID NOT NULL,
  "exported_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "report_exports_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "reports_case_id_report_type_version_key" ON "reports"("case_id", "report_type", "version");
CREATE INDEX "reports_case_id_report_type_idx" ON "reports"("case_id", "report_type");
CREATE INDEX "report_exports_report_id_idx" ON "report_exports"("report_id");

ALTER TABLE "reports" ADD CONSTRAINT "reports_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "reports" ADD CONSTRAINT "reports_generated_by_fkey" FOREIGN KEY ("generated_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "report_exports" ADD CONSTRAINT "report_exports_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "report_exports" ADD CONSTRAINT "report_exports_exported_by_fkey" FOREIGN KEY ("exported_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
