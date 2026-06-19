CREATE EXTENSION IF NOT EXISTS "pgcrypto";

ALTER TYPE "TimelineEventType" ADD VALUE IF NOT EXISTS 'EVIDENCE_CREATED';
ALTER TYPE "TimelineEventType" ADD VALUE IF NOT EXISTS 'EVIDENCE_UPLOADED';
ALTER TYPE "TimelineEventType" ADD VALUE IF NOT EXISTS 'EVIDENCE_TRANSFERRED';
ALTER TYPE "TimelineEventType" ADD VALUE IF NOT EXISTS 'HASH_VERIFIED';
ALTER TYPE "TimelineEventType" ADD VALUE IF NOT EXISTS 'DUPLICATE_DETECTED';

ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'EVIDENCE_CREATED';
ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'EVIDENCE_UPDATED';
ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'EVIDENCE_TRANSFERRED';
ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'HASH_VERIFIED';
ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'DUPLICATE_DETECTED';

CREATE TYPE "EvidenceType" AS ENUM ('PHYSICAL', 'DIGITAL', 'DOCUMENT', 'AUDIO', 'VIDEO', 'IMAGE', 'FORENSIC');
CREATE TYPE "EvidenceStatus" AS ENUM ('COLLECTED', 'STORED', 'SENT_TO_LAB', 'UNDER_ANALYSIS', 'SUBMITTED_TO_COURT', 'CLOSED');
CREATE TYPE "EvidenceIntegrityStatus" AS ENUM ('VERIFIED', 'FAILED');
CREATE TYPE "EvidenceAuthenticityStatus" AS ENUM ('ORIGINAL', 'DUPLICATE', 'UNKNOWN');

CREATE TABLE "evidence_sequences" (
  "id" INTEGER NOT NULL DEFAULT 1,
  "last_value" INTEGER NOT NULL DEFAULT 0,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "evidence_sequences_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "evidence" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "case_id" UUID NOT NULL,
  "evidence_id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "evidence_type" "EvidenceType" NOT NULL,
  "status" "EvidenceStatus" NOT NULL DEFAULT 'COLLECTED',
  "collection_time" TIMESTAMP(3) NOT NULL,
  "collection_officer_id" UUID NOT NULL,
  "gps_location" JSONB,
  "current_holder_id" UUID NOT NULL,
  "storage_location" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "evidence_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "evidence_transfers" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "evidence_id" UUID NOT NULL,
  "from_officer_id" UUID NOT NULL,
  "to_officer_id" UUID NOT NULL,
  "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "reason" TEXT NOT NULL,
  "notes" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "evidence_transfers_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "evidence_files" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "evidence_id" UUID NOT NULL,
  "mime_type" TEXT NOT NULL,
  "file_size" INTEGER NOT NULL,
  "original_filename" TEXT NOT NULL,
  "storage_path" TEXT NOT NULL,
  "uploaded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "evidence_files_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "evidence_hashes" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "evidence_id" UUID NOT NULL,
  "file_id" UUID NOT NULL,
  "algorithm" TEXT NOT NULL DEFAULT 'SHA256',
  "hash_value" TEXT NOT NULL,
  "integrity_status" "EvidenceIntegrityStatus" NOT NULL DEFAULT 'VERIFIED',
  "authenticity_status" "EvidenceAuthenticityStatus" NOT NULL DEFAULT 'ORIGINAL',
  "metadata" JSONB,
  "is_duplicate" BOOLEAN NOT NULL DEFAULT false,
  "duplicate_of_hash_id" UUID,
  "verified_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "evidence_hashes_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "evidence_evidence_id_key" ON "evidence"("evidence_id");
CREATE UNIQUE INDEX "evidence_hashes_file_id_key" ON "evidence_hashes"("file_id");
CREATE INDEX "evidence_case_id_idx" ON "evidence"("case_id");
CREATE INDEX "evidence_evidence_type_idx" ON "evidence"("evidence_type");
CREATE INDEX "evidence_status_idx" ON "evidence"("status");
CREATE INDEX "evidence_transfers_evidence_id_timestamp_idx" ON "evidence_transfers"("evidence_id", "timestamp");
CREATE INDEX "evidence_files_evidence_id_idx" ON "evidence_files"("evidence_id");
CREATE INDEX "evidence_hashes_hash_value_idx" ON "evidence_hashes"("hash_value");
CREATE INDEX "evidence_hashes_evidence_id_idx" ON "evidence_hashes"("evidence_id");

ALTER TABLE "evidence" ADD CONSTRAINT "evidence_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "evidence" ADD CONSTRAINT "evidence_collection_officer_id_fkey" FOREIGN KEY ("collection_officer_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "evidence" ADD CONSTRAINT "evidence_current_holder_id_fkey" FOREIGN KEY ("current_holder_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "evidence_transfers" ADD CONSTRAINT "evidence_transfers_evidence_id_fkey" FOREIGN KEY ("evidence_id") REFERENCES "evidence"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "evidence_transfers" ADD CONSTRAINT "evidence_transfers_from_officer_id_fkey" FOREIGN KEY ("from_officer_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "evidence_transfers" ADD CONSTRAINT "evidence_transfers_to_officer_id_fkey" FOREIGN KEY ("to_officer_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "evidence_files" ADD CONSTRAINT "evidence_files_evidence_id_fkey" FOREIGN KEY ("evidence_id") REFERENCES "evidence"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "evidence_hashes" ADD CONSTRAINT "evidence_hashes_evidence_id_fkey" FOREIGN KEY ("evidence_id") REFERENCES "evidence"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "evidence_hashes" ADD CONSTRAINT "evidence_hashes_file_id_fkey" FOREIGN KEY ("file_id") REFERENCES "evidence_files"("id") ON DELETE CASCADE ON UPDATE CASCADE;
