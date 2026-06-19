ALTER TYPE "TimelineEventType" ADD VALUE IF NOT EXISTS 'CRIME_SCENE_STARTED';
ALTER TYPE "TimelineEventType" ADD VALUE IF NOT EXISTS 'CHECKLIST_COMPLETED';
ALTER TYPE "TimelineEventType" ADD VALUE IF NOT EXISTS 'PHOTO_CAPTURED';
ALTER TYPE "TimelineEventType" ADD VALUE IF NOT EXISTS 'VOICE_NOTE_RECORDED';
ALTER TYPE "TimelineEventType" ADD VALUE IF NOT EXISTS 'CRIME_SCENE_COMPLETED';

ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'CRIME_SCENE_STARTED';
ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'CHECKLIST_COMPLETED';
ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'PHOTO_CAPTURED';
ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'VOICE_NOTE_RECORDED';
ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'CRIME_SCENE_COMPLETED';

CREATE TYPE "CrimeSceneSessionStatus" AS ENUM ('STARTED', 'IN_PROGRESS', 'COMPLETED', 'SYNC_PENDING');
CREATE TYPE "SyncQueueStatus" AS ENUM ('PENDING', 'SYNCED', 'FAILED');

CREATE TABLE "crime_scene_sessions" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "case_id" UUID NOT NULL,
  "officer_id" UUID NOT NULL,
  "crime_type" TEXT NOT NULL,
  "started_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "completed_at" TIMESTAMP(3),
  "gps_location" JSONB,
  "notes" TEXT,
  "status" "CrimeSceneSessionStatus" NOT NULL DEFAULT 'STARTED',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "crime_scene_sessions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "crime_scene_checklists" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "crime_type" TEXT NOT NULL,
  "title" TEXT NOT NULL,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "crime_scene_checklists_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "crime_scene_checklist_items" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "checklist_id" UUID,
  "session_id" UUID NOT NULL,
  "label" TEXT NOT NULL,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "is_completed" BOOLEAN NOT NULL DEFAULT false,
  "completed_at" TIMESTAMP(3),
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "crime_scene_checklist_items_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "crime_scene_photos" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "session_id" UUID NOT NULL,
  "case_id" UUID NOT NULL,
  "officer_id" UUID NOT NULL,
  "filename" TEXT NOT NULL,
  "storage_path" TEXT NOT NULL,
  "mime_type" TEXT NOT NULL,
  "file_size" INTEGER NOT NULL,
  "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "gps_location" JSONB,
  "notes" TEXT,
  "evidence_id" UUID,
  CONSTRAINT "crime_scene_photos_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "crime_scene_voice_notes" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "session_id" UUID NOT NULL,
  "case_id" UUID NOT NULL,
  "officer_id" UUID NOT NULL,
  "filename" TEXT NOT NULL,
  "storage_path" TEXT NOT NULL,
  "mime_type" TEXT NOT NULL,
  "file_size" INTEGER NOT NULL,
  "duration" INTEGER,
  "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "notes" TEXT,
  "evidence_id" UUID,
  CONSTRAINT "crime_scene_voice_notes_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "sync_queue" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "user_id" UUID NOT NULL,
  "action_type" TEXT NOT NULL,
  "payload" JSONB NOT NULL,
  "status" "SyncQueueStatus" NOT NULL DEFAULT 'PENDING',
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "sync_queue_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "crime_scene_checklists_crime_type_key" ON "crime_scene_checklists"("crime_type");
CREATE INDEX "crime_scene_sessions_case_id_idx" ON "crime_scene_sessions"("case_id");
CREATE INDEX "crime_scene_sessions_officer_id_idx" ON "crime_scene_sessions"("officer_id");
CREATE INDEX "crime_scene_sessions_status_idx" ON "crime_scene_sessions"("status");
CREATE INDEX "crime_scene_checklist_items_session_id_idx" ON "crime_scene_checklist_items"("session_id");
CREATE INDEX "crime_scene_photos_session_id_idx" ON "crime_scene_photos"("session_id");
CREATE INDEX "crime_scene_photos_case_id_idx" ON "crime_scene_photos"("case_id");
CREATE INDEX "crime_scene_voice_notes_session_id_idx" ON "crime_scene_voice_notes"("session_id");
CREATE INDEX "crime_scene_voice_notes_case_id_idx" ON "crime_scene_voice_notes"("case_id");
CREATE INDEX "sync_queue_user_id_status_idx" ON "sync_queue"("user_id", "status");

ALTER TABLE "crime_scene_sessions" ADD CONSTRAINT "crime_scene_sessions_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "crime_scene_sessions" ADD CONSTRAINT "crime_scene_sessions_officer_id_fkey" FOREIGN KEY ("officer_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "crime_scene_checklist_items" ADD CONSTRAINT "crime_scene_checklist_items_checklist_id_fkey" FOREIGN KEY ("checklist_id") REFERENCES "crime_scene_checklists"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "crime_scene_checklist_items" ADD CONSTRAINT "crime_scene_checklist_items_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "crime_scene_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "crime_scene_photos" ADD CONSTRAINT "crime_scene_photos_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "crime_scene_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "crime_scene_photos" ADD CONSTRAINT "crime_scene_photos_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "crime_scene_photos" ADD CONSTRAINT "crime_scene_photos_officer_id_fkey" FOREIGN KEY ("officer_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "crime_scene_photos" ADD CONSTRAINT "crime_scene_photos_evidence_id_fkey" FOREIGN KEY ("evidence_id") REFERENCES "evidence"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "crime_scene_voice_notes" ADD CONSTRAINT "crime_scene_voice_notes_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "crime_scene_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "crime_scene_voice_notes" ADD CONSTRAINT "crime_scene_voice_notes_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "crime_scene_voice_notes" ADD CONSTRAINT "crime_scene_voice_notes_officer_id_fkey" FOREIGN KEY ("officer_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "crime_scene_voice_notes" ADD CONSTRAINT "crime_scene_voice_notes_evidence_id_fkey" FOREIGN KEY ("evidence_id") REFERENCES "evidence"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "sync_queue" ADD CONSTRAINT "sync_queue_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
