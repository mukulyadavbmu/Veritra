ALTER TYPE "CaseStatus" ADD VALUE IF NOT EXISTS 'FIR_REGISTERED';
ALTER TYPE "CaseStatus" ADD VALUE IF NOT EXISTS 'CRIME_SCENE_VISITED';
ALTER TYPE "CaseStatus" ADD VALUE IF NOT EXISTS 'EVIDENCE_COLLECTION_ONGOING';
ALTER TYPE "CaseStatus" ADD VALUE IF NOT EXISTS 'SUSPECT_IDENTIFIED';
ALTER TYPE "CaseStatus" ADD VALUE IF NOT EXISTS 'SUSPECT_ARRESTED';
ALTER TYPE "CaseStatus" ADD VALUE IF NOT EXISTS 'CHARGESHEET_PREPARED';
ALTER TYPE "CaseStatus" ADD VALUE IF NOT EXISTS 'SENT_TO_COURT';
ALTER TYPE "CaseStatus" ADD VALUE IF NOT EXISTS 'CASE_CLOSED';

ALTER TYPE "TimelineEventType" ADD VALUE IF NOT EXISTS 'FIR_REGISTERED';
ALTER TYPE "TimelineEventType" ADD VALUE IF NOT EXISTS 'CASE_ATTACHMENT_ADDED';
ALTER TYPE "TimelineEventType" ADD VALUE IF NOT EXISTS 'MANUAL_ENTRY';

ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'FIR_CREATED';
ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'CASE_ATTACHMENT_ADDED';
ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'TIMELINE_EXPORTED';

CREATE TYPE "RiskLevel" AS ENUM ('LOW', 'MEDIUM', 'HIGH');

ALTER TABLE "cases" ADD COLUMN IF NOT EXISTS "complainant_name" TEXT;
ALTER TABLE "cases" ADD COLUMN IF NOT EXISTS "complainant_phone" TEXT;
ALTER TABLE "cases" ADD COLUMN IF NOT EXISTS "complainant_address" TEXT;
CREATE INDEX IF NOT EXISTS "cases_complainant_phone_idx" ON "cases"("complainant_phone");

CREATE TABLE "fir_sequences" (
  "year" INTEGER NOT NULL,
  "last_value" INTEGER NOT NULL DEFAULT 0,
  "updated_at" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "fir_sequences_pkey" PRIMARY KEY ("year")
);

CREATE TABLE "login_history" (
  "id" UUID NOT NULL,
  "user_id" UUID,
  "login_time" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "ip_address" TEXT,
  "user_agent" TEXT,
  "success" BOOLEAN NOT NULL,

  CONSTRAINT "login_history_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "evidence" ADD COLUMN IF NOT EXISTS "qr_code" TEXT;
ALTER TABLE "evidence" ADD COLUMN IF NOT EXISTS "barcode" TEXT;
ALTER TABLE "evidence_files" ADD COLUMN IF NOT EXISTS "uploaded_by_id" UUID;
ALTER TABLE "evidence_files" ADD COLUMN IF NOT EXISTS "metadata" JSONB;

CREATE TABLE "fir_records" (
  "id" UUID NOT NULL,
  "case_id" UUID NOT NULL,
  "fir_number" TEXT NOT NULL,
  "fir_date" TIMESTAMP(3) NOT NULL,
  "station" TEXT NOT NULL,
  "filed_by" TEXT NOT NULL,
  "document_file_id" UUID,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "fir_records_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "case_attachments" (
  "id" UUID NOT NULL,
  "case_id" UUID NOT NULL,
  "title" TEXT NOT NULL,
  "attachment_type" TEXT NOT NULL,
  "document_file_id" UUID NOT NULL,
  "uploaded_by_id" UUID NOT NULL,
  "uploaded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "case_attachments_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "fir_records_fir_number_key" ON "fir_records"("fir_number");
CREATE INDEX "fir_records_case_id_idx" ON "fir_records"("case_id");
CREATE INDEX "fir_records_fir_date_idx" ON "fir_records"("fir_date");
CREATE INDEX "case_attachments_case_id_uploaded_at_idx" ON "case_attachments"("case_id", "uploaded_at");
CREATE INDEX "login_history_user_id_login_time_idx" ON "login_history"("user_id", "login_time");
CREATE INDEX "login_history_success_login_time_idx" ON "login_history"("success", "login_time");

ALTER TABLE "login_history"
  ADD CONSTRAINT "login_history_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "fir_records"
  ADD CONSTRAINT "fir_records_case_id_fkey"
  FOREIGN KEY ("case_id") REFERENCES "cases"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "fir_records"
  ADD CONSTRAINT "fir_records_document_file_id_fkey"
  FOREIGN KEY ("document_file_id") REFERENCES "evidence_files"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "case_attachments"
  ADD CONSTRAINT "case_attachments_case_id_fkey"
  FOREIGN KEY ("case_id") REFERENCES "cases"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "case_attachments"
  ADD CONSTRAINT "case_attachments_document_file_id_fkey"
  FOREIGN KEY ("document_file_id") REFERENCES "evidence_files"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "public_intelligence_reports" ADD COLUMN IF NOT EXISTS "risk_level" "RiskLevel" NOT NULL DEFAULT 'LOW';
ALTER TABLE "public_intelligence_reports" ADD COLUMN IF NOT EXISTS "risk_factors" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[];
