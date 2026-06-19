ALTER TYPE "TimelineEventType" ADD VALUE IF NOT EXISTS 'SUSPECT_ADDED';
ALTER TYPE "TimelineEventType" ADD VALUE IF NOT EXISTS 'WITNESS_ADDED';
ALTER TYPE "TimelineEventType" ADD VALUE IF NOT EXISTS 'VICTIM_ADDED';
ALTER TYPE "TimelineEventType" ADD VALUE IF NOT EXISTS 'TASK_CREATED';
ALTER TYPE "TimelineEventType" ADD VALUE IF NOT EXISTS 'TASK_COMPLETED';

ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'CASE_CREATED';
ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'CASE_UPDATED';
ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'OFFICER_ASSIGNED';
ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'SUSPECT_ADDED';
ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'WITNESS_ADDED';
ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'VICTIM_ADDED';
ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'NOTE_ADDED';
ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'TASK_CREATED';
ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'TASK_COMPLETED';

CREATE TYPE "PersonStatus" AS ENUM ('ACTIVE', 'CLEARED', 'UNAVAILABLE');
CREATE TYPE "TaskStatus" AS ENUM ('TODO', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');

ALTER TABLE "cases" ADD COLUMN "description" TEXT;

CREATE TABLE "case_sequences" (
  "year" INTEGER NOT NULL,
  "last_value" INTEGER NOT NULL DEFAULT 0,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "case_sequences_pkey" PRIMARY KEY ("year")
);

CREATE TABLE "suspects" (
  "id" UUID NOT NULL,
  "case_id" UUID NOT NULL,
  "full_name" TEXT NOT NULL,
  "alias" TEXT,
  "age" INTEGER,
  "gender" TEXT,
  "phone" TEXT,
  "address" TEXT,
  "status" "PersonStatus" NOT NULL DEFAULT 'ACTIVE',
  "description" TEXT,
  "metadata" JSONB,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "suspects_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "witnesses" (
  "id" UUID NOT NULL,
  "case_id" UUID NOT NULL,
  "full_name" TEXT NOT NULL,
  "phone" TEXT,
  "address" TEXT,
  "statement" TEXT,
  "status" "PersonStatus" NOT NULL DEFAULT 'ACTIVE',
  "metadata" JSONB,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "witnesses_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "victims" (
  "id" UUID NOT NULL,
  "case_id" UUID NOT NULL,
  "full_name" TEXT NOT NULL,
  "phone" TEXT,
  "address" TEXT,
  "status" "PersonStatus" NOT NULL DEFAULT 'ACTIVE',
  "impact_note" TEXT,
  "metadata" JSONB,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "victims_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "case_notes" (
  "id" UUID NOT NULL,
  "case_id" UUID NOT NULL,
  "author_id" UUID NOT NULL,
  "title" TEXT,
  "body" TEXT NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "case_notes_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "tasks" (
  "id" UUID NOT NULL,
  "case_id" UUID NOT NULL,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "status" "TaskStatus" NOT NULL DEFAULT 'TODO',
  "priority" "CasePriority" NOT NULL DEFAULT 'MEDIUM',
  "created_by_id" UUID NOT NULL,
  "assigned_to_id" UUID,
  "due_at" TIMESTAMP(3),
  "completed_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "tasks_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "suspects_case_id_idx" ON "suspects"("case_id");
CREATE INDEX "witnesses_case_id_idx" ON "witnesses"("case_id");
CREATE INDEX "victims_case_id_idx" ON "victims"("case_id");
CREATE INDEX "case_notes_case_id_created_at_idx" ON "case_notes"("case_id", "created_at");
CREATE INDEX "tasks_case_id_status_idx" ON "tasks"("case_id", "status");
CREATE INDEX "tasks_assigned_to_id_idx" ON "tasks"("assigned_to_id");

ALTER TABLE "suspects" ADD CONSTRAINT "suspects_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "witnesses" ADD CONSTRAINT "witnesses_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "victims" ADD CONSTRAINT "victims_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "case_notes" ADD CONSTRAINT "case_notes_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "case_notes" ADD CONSTRAINT "case_notes_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_assigned_to_id_fkey" FOREIGN KEY ("assigned_to_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
