ALTER TYPE "TimelineEventType" ADD VALUE IF NOT EXISTS 'PORTAL_ACCESS_GRANTED';
ALTER TYPE "TimelineEventType" ADD VALUE IF NOT EXISTS 'DOCUMENT_REQUESTED';
ALTER TYPE "TimelineEventType" ADD VALUE IF NOT EXISTS 'DOCUMENT_UPLOADED';
ALTER TYPE "TimelineEventType" ADD VALUE IF NOT EXISTS 'APPOINTMENT_CREATED';
ALTER TYPE "TimelineEventType" ADD VALUE IF NOT EXISTS 'NOTICE_SENT';

ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'PORTAL_ACCESS_GRANTED';
ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'PORTAL_ACCESS_REVOKED';
ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'DOCUMENT_REQUESTED';
ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'DOCUMENT_UPLOADED';
ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'APPOINTMENT_CREATED';
ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'NOTICE_SENT';

CREATE TYPE "PortalUserStatus" AS ENUM ('ACTIVE', 'REVOKED');
CREATE TYPE "AppointmentType" AS ENUM ('INTERVIEW', 'STATEMENT', 'EVIDENCE_REVIEW', 'COURT_PREPARATION', 'FOLLOW_UP');
CREATE TYPE "AppointmentStatus" AS ENUM ('SCHEDULED', 'COMPLETED', 'CANCELLED');
CREATE TYPE "NotificationType" AS ENUM ('NOTICE', 'APPOINTMENT', 'DOCUMENT_REQUEST', 'CASE_STATUS');
CREATE TYPE "DocumentRequestStatus" AS ENUM ('PENDING', 'UPLOADED', 'REVIEWED', 'CANCELLED');

CREATE TABLE "portal_users" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "case_id" UUID NOT NULL,
  "linked_victim_id" UUID,
  "linked_witness_id" UUID,
  "email" TEXT NOT NULL,
  "phone" TEXT,
  "status" "PortalUserStatus" NOT NULL DEFAULT 'ACTIVE',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "portal_users_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "portal_access_tokens" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "portal_user_id" UUID NOT NULL,
  "token" TEXT NOT NULL,
  "expires_at" TIMESTAMP(3) NOT NULL,
  "used_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "portal_access_tokens_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "appointments" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "case_id" UUID NOT NULL,
  "participant_id" UUID NOT NULL,
  "type" "AppointmentType" NOT NULL,
  "scheduled_at" TIMESTAMP(3) NOT NULL,
  "location" TEXT NOT NULL,
  "status" "AppointmentStatus" NOT NULL DEFAULT 'SCHEDULED',
  "notes" TEXT,
  "created_by_id" UUID,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "appointments_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "notifications" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "portal_user_id" UUID NOT NULL,
  "title" TEXT NOT NULL,
  "message" TEXT NOT NULL,
  "type" "NotificationType" NOT NULL,
  "read_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "document_requests" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "case_id" UUID NOT NULL,
  "requested_from" UUID NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "status" "DocumentRequestStatus" NOT NULL DEFAULT 'PENDING',
  "uploaded_file_id" UUID,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "document_requests_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "portal_users_case_id_email_key" ON "portal_users"("case_id", "email");
CREATE UNIQUE INDEX "portal_access_tokens_token_key" ON "portal_access_tokens"("token");
CREATE INDEX "portal_users_case_id_status_idx" ON "portal_users"("case_id", "status");
CREATE INDEX "portal_users_email_idx" ON "portal_users"("email");
CREATE INDEX "portal_access_tokens_portal_user_id_idx" ON "portal_access_tokens"("portal_user_id");
CREATE INDEX "portal_access_tokens_token_idx" ON "portal_access_tokens"("token");
CREATE INDEX "appointments_case_id_scheduled_at_idx" ON "appointments"("case_id", "scheduled_at");
CREATE INDEX "appointments_participant_id_status_idx" ON "appointments"("participant_id", "status");
CREATE INDEX "notifications_portal_user_id_read_at_idx" ON "notifications"("portal_user_id", "read_at");
CREATE INDEX "document_requests_case_id_status_idx" ON "document_requests"("case_id", "status");
CREATE INDEX "document_requests_requested_from_status_idx" ON "document_requests"("requested_from", "status");

ALTER TABLE "portal_users" ADD CONSTRAINT "portal_users_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "portal_users" ADD CONSTRAINT "portal_users_linked_victim_id_fkey" FOREIGN KEY ("linked_victim_id") REFERENCES "victims"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "portal_users" ADD CONSTRAINT "portal_users_linked_witness_id_fkey" FOREIGN KEY ("linked_witness_id") REFERENCES "witnesses"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "portal_access_tokens" ADD CONSTRAINT "portal_access_tokens_portal_user_id_fkey" FOREIGN KEY ("portal_user_id") REFERENCES "portal_users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_participant_id_fkey" FOREIGN KEY ("participant_id") REFERENCES "portal_users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "appointments" ADD CONSTRAINT "appointments_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "notifications" ADD CONSTRAINT "notifications_portal_user_id_fkey" FOREIGN KEY ("portal_user_id") REFERENCES "portal_users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "document_requests" ADD CONSTRAINT "document_requests_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "document_requests" ADD CONSTRAINT "document_requests_requested_from_fkey" FOREIGN KEY ("requested_from") REFERENCES "portal_users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "document_requests" ADD CONSTRAINT "document_requests_uploaded_file_id_fkey" FOREIGN KEY ("uploaded_file_id") REFERENCES "evidence_files"("id") ON DELETE SET NULL ON UPDATE CASCADE;
