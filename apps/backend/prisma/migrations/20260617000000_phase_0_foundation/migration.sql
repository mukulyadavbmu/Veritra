CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TYPE "RoleCode" AS ENUM (
  'ADMIN',
  'SHO',
  'INVESTIGATING_OFFICER',
  'CRIME_SCENE_OFFICER',
  'FORENSIC_OFFICER',
  'VICTIM_WITNESS'
);

CREATE TYPE "CaseStatus" AS ENUM (
  'DRAFT',
  'OPEN',
  'UNDER_INVESTIGATION',
  'ON_HOLD',
  'CLOSED',
  'ARCHIVED'
);

CREATE TYPE "CasePriority" AS ENUM (
  'LOW',
  'MEDIUM',
  'HIGH',
  'CRITICAL'
);

CREATE TYPE "AssignmentStatus" AS ENUM (
  'ACTIVE',
  'RELEASED'
);

CREATE TYPE "TimelineEventType" AS ENUM (
  'CASE_CREATED',
  'CASE_UPDATED',
  'OFFICER_ASSIGNED',
  'STATUS_CHANGED',
  'NOTE_ADDED',
  'SYSTEM_EVENT'
);

CREATE TYPE "AuditActionType" AS ENUM (
  'CREATE',
  'READ',
  'UPDATE',
  'DELETE',
  'LOGIN',
  'LOGOUT',
  'TOKEN_REFRESH',
  'ASSIGN',
  'STATUS_CHANGE'
);

CREATE TABLE "roles" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "code" "RoleCode" NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "permissions" TEXT[] DEFAULT ARRAY[]::TEXT[],
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "users" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "email" TEXT NOT NULL,
  "password_hash" TEXT NOT NULL,
  "full_name" TEXT NOT NULL,
  "badge_number" TEXT,
  "phone" TEXT,
  "is_active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  "role_id" UUID NOT NULL,

  CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "cases" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "case_id" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "status" "CaseStatus" NOT NULL DEFAULT 'DRAFT',
  "priority" "CasePriority" NOT NULL DEFAULT 'MEDIUM',
  "crime_type" TEXT NOT NULL,
  "location" JSONB NOT NULL,
  "created_by_id" UUID NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,

  CONSTRAINT "cases_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "case_assignments" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "case_id" UUID NOT NULL,
  "user_id" UUID NOT NULL,
  "role_on_case" TEXT NOT NULL,
  "status" "AssignmentStatus" NOT NULL DEFAULT 'ACTIVE',
  "assigned_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "released_at" TIMESTAMP(3),

  CONSTRAINT "case_assignments_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "timeline_events" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "case_id" UUID NOT NULL,
  "event_type" "TimelineEventType" NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "actor_id" UUID,
  "occurred_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "metadata" JSONB,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "timeline_events_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "audit_logs" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "action_type" "AuditActionType" NOT NULL,
  "user_id" UUID,
  "case_id" UUID,
  "target_entity" TEXT NOT NULL,
  "target_id" TEXT,
  "ip_address" TEXT,
  "user_agent" TEXT,
  "metadata" JSONB,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "roles_code_key" ON "roles"("code");
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
CREATE UNIQUE INDEX "users_badge_number_key" ON "users"("badge_number");
CREATE UNIQUE INDEX "cases_case_id_key" ON "cases"("case_id");
CREATE INDEX "cases_status_idx" ON "cases"("status");
CREATE INDEX "cases_priority_idx" ON "cases"("priority");
CREATE INDEX "cases_crime_type_idx" ON "cases"("crime_type");
CREATE INDEX "case_assignments_user_id_idx" ON "case_assignments"("user_id");
CREATE UNIQUE INDEX "case_assignments_case_id_user_id_role_on_case_key" ON "case_assignments"("case_id", "user_id", "role_on_case");
CREATE INDEX "timeline_events_case_id_occurred_at_idx" ON "timeline_events"("case_id", "occurred_at");
CREATE INDEX "timeline_events_event_type_idx" ON "timeline_events"("event_type");
CREATE INDEX "audit_logs_action_type_idx" ON "audit_logs"("action_type");
CREATE INDEX "audit_logs_target_entity_target_id_idx" ON "audit_logs"("target_entity", "target_id");
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs"("created_at");

ALTER TABLE "users"
  ADD CONSTRAINT "users_role_id_fkey"
  FOREIGN KEY ("role_id") REFERENCES "roles"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "cases"
  ADD CONSTRAINT "cases_created_by_id_fkey"
  FOREIGN KEY ("created_by_id") REFERENCES "users"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "case_assignments"
  ADD CONSTRAINT "case_assignments_case_id_fkey"
  FOREIGN KEY ("case_id") REFERENCES "cases"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "case_assignments"
  ADD CONSTRAINT "case_assignments_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "timeline_events"
  ADD CONSTRAINT "timeline_events_case_id_fkey"
  FOREIGN KEY ("case_id") REFERENCES "cases"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "timeline_events"
  ADD CONSTRAINT "timeline_events_actor_id_fkey"
  FOREIGN KEY ("actor_id") REFERENCES "users"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "audit_logs"
  ADD CONSTRAINT "audit_logs_user_id_fkey"
  FOREIGN KEY ("user_id") REFERENCES "users"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "audit_logs"
  ADD CONSTRAINT "audit_logs_case_id_fkey"
  FOREIGN KEY ("case_id") REFERENCES "cases"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
