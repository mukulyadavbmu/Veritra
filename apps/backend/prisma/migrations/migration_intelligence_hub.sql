-- CreateEnum
CREATE TYPE "RoleCode" AS ENUM ('ADMIN', 'SHO', 'INVESTIGATING_OFFICER', 'CRIME_SCENE_OFFICER', 'FORENSIC_OFFICER', 'VICTIM_WITNESS');

-- CreateEnum
CREATE TYPE "CaseStatus" AS ENUM ('DRAFT', 'OPEN', 'UNDER_INVESTIGATION', 'ON_HOLD', 'CLOSED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "CasePriority" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL');

-- CreateEnum
CREATE TYPE "AssignmentStatus" AS ENUM ('ACTIVE', 'RELEASED');

-- CreateEnum
CREATE TYPE "TimelineEventType" AS ENUM ('CASE_CREATED', 'CASE_UPDATED', 'OFFICER_ASSIGNED', 'STATUS_CHANGED', 'SUSPECT_ADDED', 'WITNESS_ADDED', 'VICTIM_ADDED', 'NOTE_ADDED', 'TASK_CREATED', 'TASK_COMPLETED', 'EVIDENCE_CREATED', 'EVIDENCE_UPLOADED', 'EVIDENCE_TRANSFERRED', 'HASH_VERIFIED', 'DUPLICATE_DETECTED', 'CRIME_SCENE_STARTED', 'CHECKLIST_COMPLETED', 'PHOTO_CAPTURED', 'VOICE_NOTE_RECORDED', 'CRIME_SCENE_COMPLETED', 'REPORT_GENERATED', 'REPORT_EXPORTED', 'COURT_PACKAGE_GENERATED', 'SIMILAR_CASES_GENERATED', 'ENTITY_LINK_CREATED', 'GRAPH_UPDATED', 'SYSTEM_EVENT');

-- CreateEnum
CREATE TYPE "AuditActionType" AS ENUM ('CREATE', 'READ', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT', 'TOKEN_REFRESH', 'ASSIGN', 'STATUS_CHANGE', 'CASE_CREATED', 'CASE_UPDATED', 'OFFICER_ASSIGNED', 'SUSPECT_ADDED', 'WITNESS_ADDED', 'VICTIM_ADDED', 'NOTE_ADDED', 'TASK_CREATED', 'TASK_COMPLETED', 'EVIDENCE_CREATED', 'EVIDENCE_UPDATED', 'EVIDENCE_TRANSFERRED', 'HASH_VERIFIED', 'DUPLICATE_DETECTED', 'CRIME_SCENE_STARTED', 'CHECKLIST_COMPLETED', 'PHOTO_CAPTURED', 'VOICE_NOTE_RECORDED', 'CRIME_SCENE_COMPLETED', 'REPORT_GENERATED', 'REPORT_EXPORTED', 'COURT_PACKAGE_GENERATED', 'SIMILAR_CASES_GENERATED', 'ENTITY_LINK_CREATED', 'GRAPH_UPDATED');

-- CreateEnum
CREATE TYPE "PersonStatus" AS ENUM ('ACTIVE', 'CLEARED', 'UNAVAILABLE');

-- CreateEnum
CREATE TYPE "TaskStatus" AS ENUM ('TODO', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "EvidenceType" AS ENUM ('PHYSICAL', 'DIGITAL', 'DOCUMENT', 'AUDIO', 'VIDEO', 'IMAGE', 'FORENSIC');

-- CreateEnum
CREATE TYPE "EvidenceStatus" AS ENUM ('COLLECTED', 'STORED', 'SENT_TO_LAB', 'UNDER_ANALYSIS', 'SUBMITTED_TO_COURT', 'CLOSED');

-- CreateEnum
CREATE TYPE "EvidenceIntegrityStatus" AS ENUM ('VERIFIED', 'FAILED');

-- CreateEnum
CREATE TYPE "EvidenceAuthenticityStatus" AS ENUM ('ORIGINAL', 'DUPLICATE', 'UNKNOWN');

-- CreateEnum
CREATE TYPE "CrimeSceneSessionStatus" AS ENUM ('STARTED', 'IN_PROGRESS', 'COMPLETED', 'SYNC_PENDING');

-- CreateEnum
CREATE TYPE "SyncQueueStatus" AS ENUM ('PENDING', 'SYNCED', 'FAILED');

-- CreateEnum
CREATE TYPE "ReportType" AS ENUM ('CASE_SUMMARY', 'EVIDENCE_REPORT', 'TIMELINE_REPORT', 'WITNESS_REPORT', 'OFFICER_ACTIVITY_REPORT', 'INVESTIGATION_REPORT', 'COURT_SUBMISSION_PACKAGE');

-- CreateEnum
CREATE TYPE "ReportStatus" AS ENUM ('GENERATED', 'EXPORTED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "ReportExportFormat" AS ENUM ('PDF', 'JSON');

-- CreateEnum
CREATE TYPE "IntelligenceEntityType" AS ENUM ('PERSON', 'PHONE', 'EMAIL', 'ADDRESS', 'VEHICLE', 'DOCUMENT', 'EVIDENCE');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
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

-- CreateTable
CREATE TABLE "roles" (
    "id" UUID NOT NULL,
    "code" "RoleCode" NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "permissions" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "roles_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cases" (
    "id" UUID NOT NULL,
    "case_id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" "CaseStatus" NOT NULL DEFAULT 'DRAFT',
    "priority" "CasePriority" NOT NULL DEFAULT 'MEDIUM',
    "crime_type" TEXT NOT NULL,
    "location" JSONB NOT NULL,
    "created_by_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cases_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "case_sequences" (
    "year" INTEGER NOT NULL,
    "last_value" INTEGER NOT NULL DEFAULT 0,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "case_sequences_pkey" PRIMARY KEY ("year")
);

-- CreateTable
CREATE TABLE "evidence_sequences" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "last_value" INTEGER NOT NULL DEFAULT 0,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "evidence_sequences_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "case_assignments" (
    "id" UUID NOT NULL,
    "case_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "role_on_case" TEXT NOT NULL,
    "status" "AssignmentStatus" NOT NULL DEFAULT 'ACTIVE',
    "assigned_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "released_at" TIMESTAMP(3),

    CONSTRAINT "case_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "timeline_events" (
    "id" UUID NOT NULL,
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

-- CreateTable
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

-- CreateTable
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

-- CreateTable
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

-- CreateTable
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

-- CreateTable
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

-- CreateTable
CREATE TABLE "evidence" (
    "id" UUID NOT NULL,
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

-- CreateTable
CREATE TABLE "evidence_transfers" (
    "id" UUID NOT NULL,
    "evidence_id" UUID NOT NULL,
    "from_officer_id" UUID NOT NULL,
    "to_officer_id" UUID NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reason" TEXT NOT NULL,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "evidence_transfers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "evidence_files" (
    "id" UUID NOT NULL,
    "evidence_id" UUID NOT NULL,
    "mime_type" TEXT NOT NULL,
    "file_size" INTEGER NOT NULL,
    "original_filename" TEXT NOT NULL,
    "storage_path" TEXT NOT NULL,
    "uploaded_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "evidence_files_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "evidence_hashes" (
    "id" UUID NOT NULL,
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

-- CreateTable
CREATE TABLE "crime_scene_sessions" (
    "id" UUID NOT NULL,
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

-- CreateTable
CREATE TABLE "crime_scene_checklists" (
    "id" UUID NOT NULL,
    "crime_type" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "crime_scene_checklists_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "crime_scene_checklist_items" (
    "id" UUID NOT NULL,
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

-- CreateTable
CREATE TABLE "crime_scene_photos" (
    "id" UUID NOT NULL,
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

-- CreateTable
CREATE TABLE "crime_scene_voice_notes" (
    "id" UUID NOT NULL,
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

-- CreateTable
CREATE TABLE "sync_queue" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "action_type" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "status" "SyncQueueStatus" NOT NULL DEFAULT 'PENDING',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sync_queue_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reports" (
    "id" UUID NOT NULL,
    "case_id" UUID NOT NULL,
    "report_type" "ReportType" NOT NULL,
    "generated_by" UUID NOT NULL,
    "generated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "ReportStatus" NOT NULL DEFAULT 'GENERATED',
    "content_json" JSONB NOT NULL,
    "version" INTEGER NOT NULL,

    CONSTRAINT "reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "report_exports" (
    "id" UUID NOT NULL,
    "report_id" UUID NOT NULL,
    "format" "ReportExportFormat" NOT NULL,
    "storage_path" TEXT NOT NULL,
    "exported_by" UUID NOT NULL,
    "exported_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "report_exports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" UUID NOT NULL,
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

-- CreateTable
CREATE TABLE "case_similarity_indexes" (
    "id" UUID NOT NULL,
    "case_id" UUID NOT NULL,
    "crime_type" TEXT NOT NULL,
    "keywords" TEXT[],
    "location_city" TEXT,
    "location_state" TEXT,
    "evidence_types" TEXT[],
    "suspect_names" TEXT[],
    "suspect_phones" TEXT[],
    "case_date" TIMESTAMP(3) NOT NULL,
    "raw_data" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "case_similarity_indexes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "case_similarity_results" (
    "id" UUID NOT NULL,
    "source_case_id" UUID NOT NULL,
    "target_case_id" UUID NOT NULL,
    "similarity_score" DOUBLE PRECISION NOT NULL,
    "factors" JSONB NOT NULL,
    "computed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "case_similarity_results_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "intelligence_entities" (
    "id" UUID NOT NULL,
    "entity_type" "IntelligenceEntityType" NOT NULL,
    "value" TEXT NOT NULL,
    "label" TEXT,
    "confidence_score" DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "intelligence_entities_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "entity_links" (
    "id" UUID NOT NULL,
    "entity_id" UUID NOT NULL,
    "case_id" UUID NOT NULL,
    "link_reason" TEXT NOT NULL,
    "edge_type" TEXT NOT NULL,
    "source_table" TEXT NOT NULL,
    "source_id" UUID NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "entity_links_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "graph_snapshot_caches" (
    "id" UUID NOT NULL,
    "case_id" UUID NOT NULL,
    "nodes_json" JSONB NOT NULL,
    "edges_json" JSONB NOT NULL,
    "node_count" INTEGER NOT NULL,
    "edge_count" INTEGER NOT NULL,
    "built_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "graph_snapshot_caches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "investigation_recommendations" (
    "id" UUID NOT NULL,
    "case_id" UUID NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "category" TEXT NOT NULL,
    "priority" TEXT NOT NULL DEFAULT 'MEDIUM',
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "investigation_recommendations_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "users_badge_number_key" ON "users"("badge_number");

-- CreateIndex
CREATE UNIQUE INDEX "roles_code_key" ON "roles"("code");

-- CreateIndex
CREATE UNIQUE INDEX "cases_case_id_key" ON "cases"("case_id");

-- CreateIndex
CREATE INDEX "cases_status_idx" ON "cases"("status");

-- CreateIndex
CREATE INDEX "cases_priority_idx" ON "cases"("priority");

-- CreateIndex
CREATE INDEX "cases_crime_type_idx" ON "cases"("crime_type");

-- CreateIndex
CREATE INDEX "case_assignments_user_id_idx" ON "case_assignments"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "case_assignments_case_id_user_id_role_on_case_key" ON "case_assignments"("case_id", "user_id", "role_on_case");

-- CreateIndex
CREATE INDEX "timeline_events_case_id_occurred_at_idx" ON "timeline_events"("case_id", "occurred_at");

-- CreateIndex
CREATE INDEX "timeline_events_event_type_idx" ON "timeline_events"("event_type");

-- CreateIndex
CREATE INDEX "suspects_case_id_idx" ON "suspects"("case_id");

-- CreateIndex
CREATE INDEX "witnesses_case_id_idx" ON "witnesses"("case_id");

-- CreateIndex
CREATE INDEX "victims_case_id_idx" ON "victims"("case_id");

-- CreateIndex
CREATE INDEX "case_notes_case_id_created_at_idx" ON "case_notes"("case_id", "created_at");

-- CreateIndex
CREATE INDEX "tasks_case_id_status_idx" ON "tasks"("case_id", "status");

-- CreateIndex
CREATE INDEX "tasks_assigned_to_id_idx" ON "tasks"("assigned_to_id");

-- CreateIndex
CREATE UNIQUE INDEX "evidence_evidence_id_key" ON "evidence"("evidence_id");

-- CreateIndex
CREATE INDEX "evidence_case_id_idx" ON "evidence"("case_id");

-- CreateIndex
CREATE INDEX "evidence_evidence_type_idx" ON "evidence"("evidence_type");

-- CreateIndex
CREATE INDEX "evidence_status_idx" ON "evidence"("status");

-- CreateIndex
CREATE INDEX "evidence_transfers_evidence_id_timestamp_idx" ON "evidence_transfers"("evidence_id", "timestamp");

-- CreateIndex
CREATE INDEX "evidence_files_evidence_id_idx" ON "evidence_files"("evidence_id");

-- CreateIndex
CREATE UNIQUE INDEX "evidence_hashes_file_id_key" ON "evidence_hashes"("file_id");

-- CreateIndex
CREATE INDEX "evidence_hashes_hash_value_idx" ON "evidence_hashes"("hash_value");

-- CreateIndex
CREATE INDEX "evidence_hashes_evidence_id_idx" ON "evidence_hashes"("evidence_id");

-- CreateIndex
CREATE INDEX "crime_scene_sessions_case_id_idx" ON "crime_scene_sessions"("case_id");

-- CreateIndex
CREATE INDEX "crime_scene_sessions_officer_id_idx" ON "crime_scene_sessions"("officer_id");

-- CreateIndex
CREATE INDEX "crime_scene_sessions_status_idx" ON "crime_scene_sessions"("status");

-- CreateIndex
CREATE UNIQUE INDEX "crime_scene_checklists_crime_type_key" ON "crime_scene_checklists"("crime_type");

-- CreateIndex
CREATE INDEX "crime_scene_checklist_items_session_id_idx" ON "crime_scene_checklist_items"("session_id");

-- CreateIndex
CREATE INDEX "crime_scene_photos_session_id_idx" ON "crime_scene_photos"("session_id");

-- CreateIndex
CREATE INDEX "crime_scene_photos_case_id_idx" ON "crime_scene_photos"("case_id");

-- CreateIndex
CREATE INDEX "crime_scene_voice_notes_session_id_idx" ON "crime_scene_voice_notes"("session_id");

-- CreateIndex
CREATE INDEX "crime_scene_voice_notes_case_id_idx" ON "crime_scene_voice_notes"("case_id");

-- CreateIndex
CREATE INDEX "sync_queue_user_id_status_idx" ON "sync_queue"("user_id", "status");

-- CreateIndex
CREATE INDEX "reports_case_id_report_type_idx" ON "reports"("case_id", "report_type");

-- CreateIndex
CREATE UNIQUE INDEX "reports_case_id_report_type_version_key" ON "reports"("case_id", "report_type", "version");

-- CreateIndex
CREATE INDEX "report_exports_report_id_idx" ON "report_exports"("report_id");

-- CreateIndex
CREATE INDEX "audit_logs_action_type_idx" ON "audit_logs"("action_type");

-- CreateIndex
CREATE INDEX "audit_logs_target_entity_target_id_idx" ON "audit_logs"("target_entity", "target_id");

-- CreateIndex
CREATE INDEX "audit_logs_created_at_idx" ON "audit_logs"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "case_similarity_indexes_case_id_key" ON "case_similarity_indexes"("case_id");

-- CreateIndex
CREATE INDEX "case_similarity_indexes_crime_type_idx" ON "case_similarity_indexes"("crime_type");

-- CreateIndex
CREATE INDEX "case_similarity_results_source_case_id_similarity_score_idx" ON "case_similarity_results"("source_case_id", "similarity_score");

-- CreateIndex
CREATE UNIQUE INDEX "case_similarity_results_source_case_id_target_case_id_key" ON "case_similarity_results"("source_case_id", "target_case_id");

-- CreateIndex
CREATE INDEX "intelligence_entities_entity_type_idx" ON "intelligence_entities"("entity_type");

-- CreateIndex
CREATE UNIQUE INDEX "intelligence_entities_entity_type_value_key" ON "intelligence_entities"("entity_type", "value");

-- CreateIndex
CREATE INDEX "entity_links_case_id_idx" ON "entity_links"("case_id");

-- CreateIndex
CREATE INDEX "entity_links_entity_id_idx" ON "entity_links"("entity_id");

-- CreateIndex
CREATE UNIQUE INDEX "entity_links_entity_id_case_id_link_reason_source_id_key" ON "entity_links"("entity_id", "case_id", "link_reason", "source_id");

-- CreateIndex
CREATE UNIQUE INDEX "graph_snapshot_caches_case_id_key" ON "graph_snapshot_caches"("case_id");

-- CreateIndex
CREATE INDEX "investigation_recommendations_case_id_status_idx" ON "investigation_recommendations"("case_id", "status");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "roles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cases" ADD CONSTRAINT "cases_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_assignments" ADD CONSTRAINT "case_assignments_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_assignments" ADD CONSTRAINT "case_assignments_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "timeline_events" ADD CONSTRAINT "timeline_events_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "timeline_events" ADD CONSTRAINT "timeline_events_actor_id_fkey" FOREIGN KEY ("actor_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "suspects" ADD CONSTRAINT "suspects_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "witnesses" ADD CONSTRAINT "witnesses_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "victims" ADD CONSTRAINT "victims_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_notes" ADD CONSTRAINT "case_notes_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_notes" ADD CONSTRAINT "case_notes_author_id_fkey" FOREIGN KEY ("author_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_created_by_id_fkey" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_assigned_to_id_fkey" FOREIGN KEY ("assigned_to_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evidence" ADD CONSTRAINT "evidence_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evidence" ADD CONSTRAINT "evidence_collection_officer_id_fkey" FOREIGN KEY ("collection_officer_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evidence" ADD CONSTRAINT "evidence_current_holder_id_fkey" FOREIGN KEY ("current_holder_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evidence_transfers" ADD CONSTRAINT "evidence_transfers_evidence_id_fkey" FOREIGN KEY ("evidence_id") REFERENCES "evidence"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evidence_transfers" ADD CONSTRAINT "evidence_transfers_from_officer_id_fkey" FOREIGN KEY ("from_officer_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evidence_transfers" ADD CONSTRAINT "evidence_transfers_to_officer_id_fkey" FOREIGN KEY ("to_officer_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evidence_files" ADD CONSTRAINT "evidence_files_evidence_id_fkey" FOREIGN KEY ("evidence_id") REFERENCES "evidence"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evidence_hashes" ADD CONSTRAINT "evidence_hashes_evidence_id_fkey" FOREIGN KEY ("evidence_id") REFERENCES "evidence"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "evidence_hashes" ADD CONSTRAINT "evidence_hashes_file_id_fkey" FOREIGN KEY ("file_id") REFERENCES "evidence_files"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crime_scene_sessions" ADD CONSTRAINT "crime_scene_sessions_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crime_scene_sessions" ADD CONSTRAINT "crime_scene_sessions_officer_id_fkey" FOREIGN KEY ("officer_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crime_scene_checklist_items" ADD CONSTRAINT "crime_scene_checklist_items_checklist_id_fkey" FOREIGN KEY ("checklist_id") REFERENCES "crime_scene_checklists"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crime_scene_checklist_items" ADD CONSTRAINT "crime_scene_checklist_items_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "crime_scene_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crime_scene_photos" ADD CONSTRAINT "crime_scene_photos_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "crime_scene_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crime_scene_photos" ADD CONSTRAINT "crime_scene_photos_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crime_scene_photos" ADD CONSTRAINT "crime_scene_photos_officer_id_fkey" FOREIGN KEY ("officer_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crime_scene_photos" ADD CONSTRAINT "crime_scene_photos_evidence_id_fkey" FOREIGN KEY ("evidence_id") REFERENCES "evidence"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crime_scene_voice_notes" ADD CONSTRAINT "crime_scene_voice_notes_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "crime_scene_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crime_scene_voice_notes" ADD CONSTRAINT "crime_scene_voice_notes_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crime_scene_voice_notes" ADD CONSTRAINT "crime_scene_voice_notes_officer_id_fkey" FOREIGN KEY ("officer_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "crime_scene_voice_notes" ADD CONSTRAINT "crime_scene_voice_notes_evidence_id_fkey" FOREIGN KEY ("evidence_id") REFERENCES "evidence"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sync_queue" ADD CONSTRAINT "sync_queue_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_generated_by_fkey" FOREIGN KEY ("generated_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_exports" ADD CONSTRAINT "report_exports_report_id_fkey" FOREIGN KEY ("report_id") REFERENCES "reports"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "report_exports" ADD CONSTRAINT "report_exports_exported_by_fkey" FOREIGN KEY ("exported_by") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_similarity_indexes" ADD CONSTRAINT "case_similarity_indexes_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_similarity_results" ADD CONSTRAINT "case_similarity_results_source_case_id_fkey" FOREIGN KEY ("source_case_id") REFERENCES "case_similarity_indexes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_similarity_results" ADD CONSTRAINT "case_similarity_results_target_case_id_fkey" FOREIGN KEY ("target_case_id") REFERENCES "case_similarity_indexes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "entity_links" ADD CONSTRAINT "entity_links_entity_id_fkey" FOREIGN KEY ("entity_id") REFERENCES "intelligence_entities"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "entity_links" ADD CONSTRAINT "entity_links_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "graph_snapshot_caches" ADD CONSTRAINT "graph_snapshot_caches_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "investigation_recommendations" ADD CONSTRAINT "investigation_recommendations_case_id_fkey" FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

