ALTER TYPE "TimelineEventType" ADD VALUE IF NOT EXISTS 'MISSING_PERSON_REGISTERED';
ALTER TYPE "TimelineEventType" ADD VALUE IF NOT EXISTS 'LEAD_SUBMITTED';
ALTER TYPE "TimelineEventType" ADD VALUE IF NOT EXISTS 'SIGHTING_REPORTED';
ALTER TYPE "TimelineEventType" ADD VALUE IF NOT EXISTS 'MISSING_PERSON_LOCATED';

ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'MISSING_PERSON_REGISTERED';
ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'LEAD_SUBMITTED';
ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'SIGHTING_REPORTED';
ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'MISSING_PERSON_LOCATED';

CREATE TYPE "MissingPersonStatus" AS ENUM ('MISSING', 'LOCATED', 'CLOSED');
CREATE TYPE "MissingPersonLeadStatus" AS ENUM ('NEW', 'UNDER_REVIEW', 'VERIFIED', 'REJECTED');

CREATE TABLE "missing_persons" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "case_id" UUID NOT NULL,
  "full_name" TEXT NOT NULL,
  "age" INTEGER,
  "gender" TEXT,
  "photo_url" TEXT,
  "last_known_location" JSONB NOT NULL,
  "last_seen_at" TIMESTAMP(3) NOT NULL,
  "physical_description" TEXT,
  "clothing_description" TEXT,
  "status" "MissingPersonStatus" NOT NULL DEFAULT 'MISSING',
  "created_by" UUID NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "missing_persons_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "missing_person_leads" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "missing_person_id" UUID NOT NULL,
  "submitted_by" TEXT NOT NULL,
  "source" TEXT NOT NULL,
  "description" TEXT NOT NULL,
  "confidence" INTEGER NOT NULL DEFAULT 50,
  "status" "MissingPersonLeadStatus" NOT NULL DEFAULT 'NEW',
  "evidence_file_id" UUID,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "missing_person_leads_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "missing_person_sightings" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "missing_person_id" UUID NOT NULL,
  "latitude" DOUBLE PRECISION NOT NULL,
  "longitude" DOUBLE PRECISION NOT NULL,
  "location_description" TEXT NOT NULL,
  "sighted_at" TIMESTAMP(3) NOT NULL,
  "reported_by" TEXT NOT NULL,
  "notes" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "missing_person_sightings_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "missing_persons_case_id_status_idx" ON "missing_persons"("case_id", "status");
CREATE INDEX "missing_persons_full_name_idx" ON "missing_persons"("full_name");
CREATE INDEX "missing_person_leads_missing_person_id_status_idx" ON "missing_person_leads"("missing_person_id", "status");
CREATE INDEX "missing_person_leads_created_at_idx" ON "missing_person_leads"("created_at");
CREATE INDEX "missing_person_sightings_missing_person_id_sighted_at_idx" ON "missing_person_sightings"("missing_person_id", "sighted_at");

ALTER TABLE "missing_persons" ADD CONSTRAINT "missing_persons_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "missing_persons" ADD CONSTRAINT "missing_persons_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "missing_person_leads" ADD CONSTRAINT "missing_person_leads_missing_person_id_fkey" FOREIGN KEY ("missing_person_id") REFERENCES "missing_persons"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "missing_person_leads" ADD CONSTRAINT "missing_person_leads_evidence_file_id_fkey" FOREIGN KEY ("evidence_file_id") REFERENCES "evidence_files"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "missing_person_sightings" ADD CONSTRAINT "missing_person_sightings_missing_person_id_fkey" FOREIGN KEY ("missing_person_id") REFERENCES "missing_persons"("id") ON DELETE CASCADE ON UPDATE CASCADE;
