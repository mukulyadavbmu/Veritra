-- Phase 5: Intelligence Hub Migration
-- Adds new enum values to TimelineEventType and AuditActionType,
-- creates IntelligenceEntityType enum,
-- and creates 6 new intelligence hub tables.

-- ================================================================
-- 1. Add new values to existing enums
-- ================================================================

ALTER TYPE "TimelineEventType" ADD VALUE IF NOT EXISTS 'SIMILAR_CASES_GENERATED';
ALTER TYPE "TimelineEventType" ADD VALUE IF NOT EXISTS 'ENTITY_LINK_CREATED';
ALTER TYPE "TimelineEventType" ADD VALUE IF NOT EXISTS 'GRAPH_UPDATED';

ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'SIMILAR_CASES_GENERATED';
ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'ENTITY_LINK_CREATED';
ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'GRAPH_UPDATED';

-- ================================================================
-- 2. New enum: IntelligenceEntityType
-- ================================================================

DO $$ BEGIN
  CREATE TYPE "IntelligenceEntityType" AS ENUM (
    'PERSON', 'PHONE', 'EMAIL', 'ADDRESS', 'VEHICLE', 'DOCUMENT', 'EVIDENCE'
  );
EXCEPTION
  WHEN duplicate_object THEN null;
END $$;

-- ================================================================
-- 3. case_similarity_indexes
-- ================================================================

CREATE TABLE IF NOT EXISTS "case_similarity_indexes" (
    "id"             UUID NOT NULL DEFAULT gen_random_uuid(),
    "case_id"        UUID NOT NULL,
    "crime_type"     TEXT NOT NULL,
    "keywords"       TEXT[] NOT NULL DEFAULT '{}',
    "location_city"  TEXT,
    "location_state" TEXT,
    "evidence_types" TEXT[] NOT NULL DEFAULT '{}',
    "suspect_names"  TEXT[] NOT NULL DEFAULT '{}',
    "suspect_phones" TEXT[] NOT NULL DEFAULT '{}',
    "case_date"      TIMESTAMPTZ NOT NULL,
    "raw_data"       JSONB,
    "created_at"     TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at"     TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "case_similarity_indexes_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "case_similarity_indexes_case_id_key"
    ON "case_similarity_indexes"("case_id");

CREATE INDEX IF NOT EXISTS "case_similarity_indexes_crime_type_idx"
    ON "case_similarity_indexes"("crime_type");

ALTER TABLE "case_similarity_indexes"
    DROP CONSTRAINT IF EXISTS "case_similarity_indexes_case_id_fkey";
ALTER TABLE "case_similarity_indexes"
    ADD CONSTRAINT "case_similarity_indexes_case_id_fkey"
    FOREIGN KEY ("case_id") REFERENCES "cases"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- ================================================================
-- 4. case_similarity_results
-- ================================================================

CREATE TABLE IF NOT EXISTS "case_similarity_results" (
    "id"               UUID NOT NULL DEFAULT gen_random_uuid(),
    "source_case_id"   UUID NOT NULL,
    "target_case_id"   UUID NOT NULL,
    "similarity_score" DOUBLE PRECISION NOT NULL,
    "factors"          JSONB NOT NULL,
    "computed_at"      TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "case_similarity_results_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "case_similarity_results_source_case_id_target_case_id_key"
    ON "case_similarity_results"("source_case_id", "target_case_id");

CREATE INDEX IF NOT EXISTS "case_similarity_results_source_case_id_similarity_score_idx"
    ON "case_similarity_results"("source_case_id", "similarity_score");

ALTER TABLE "case_similarity_results"
    DROP CONSTRAINT IF EXISTS "case_similarity_results_source_case_id_fkey";
ALTER TABLE "case_similarity_results"
    ADD CONSTRAINT "case_similarity_results_source_case_id_fkey"
    FOREIGN KEY ("source_case_id") REFERENCES "case_similarity_indexes"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "case_similarity_results"
    DROP CONSTRAINT IF EXISTS "case_similarity_results_target_case_id_fkey";
ALTER TABLE "case_similarity_results"
    ADD CONSTRAINT "case_similarity_results_target_case_id_fkey"
    FOREIGN KEY ("target_case_id") REFERENCES "case_similarity_indexes"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

-- ================================================================
-- 5. intelligence_entities
-- ================================================================

CREATE TABLE IF NOT EXISTS "intelligence_entities" (
    "id"               UUID NOT NULL DEFAULT gen_random_uuid(),
    "entity_type"      "IntelligenceEntityType" NOT NULL,
    "value"            TEXT NOT NULL,
    "label"            TEXT,
    "confidence_score" DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    "metadata"         JSONB,
    "created_at"       TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at"       TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "intelligence_entities_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "intelligence_entities_entity_type_value_key"
    ON "intelligence_entities"("entity_type", "value");

CREATE INDEX IF NOT EXISTS "intelligence_entities_entity_type_idx"
    ON "intelligence_entities"("entity_type");

-- ================================================================
-- 6. entity_links
-- ================================================================

CREATE TABLE IF NOT EXISTS "entity_links" (
    "id"           UUID NOT NULL DEFAULT gen_random_uuid(),
    "entity_id"    UUID NOT NULL,
    "case_id"      UUID NOT NULL,
    "link_reason"  TEXT NOT NULL,
    "edge_type"    TEXT NOT NULL,
    "source_table" TEXT NOT NULL,
    "source_id"    UUID NOT NULL,
    "created_at"   TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "entity_links_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "entity_links_entity_id_case_id_link_reason_source_id_key"
    ON "entity_links"("entity_id", "case_id", "link_reason", "source_id");

CREATE INDEX IF NOT EXISTS "entity_links_case_id_idx"  ON "entity_links"("case_id");
CREATE INDEX IF NOT EXISTS "entity_links_entity_id_idx" ON "entity_links"("entity_id");

ALTER TABLE "entity_links"
    DROP CONSTRAINT IF EXISTS "entity_links_entity_id_fkey";
ALTER TABLE "entity_links"
    ADD CONSTRAINT "entity_links_entity_id_fkey"
    FOREIGN KEY ("entity_id") REFERENCES "intelligence_entities"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "entity_links"
    DROP CONSTRAINT IF EXISTS "entity_links_case_id_fkey";
ALTER TABLE "entity_links"
    ADD CONSTRAINT "entity_links_case_id_fkey"
    FOREIGN KEY ("case_id") REFERENCES "cases"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

-- ================================================================
-- 7. graph_snapshot_caches
-- ================================================================

CREATE TABLE IF NOT EXISTS "graph_snapshot_caches" (
    "id"          UUID NOT NULL DEFAULT gen_random_uuid(),
    "case_id"     UUID NOT NULL,
    "nodes_json"  JSONB NOT NULL,
    "edges_json"  JSONB NOT NULL,
    "node_count"  INTEGER NOT NULL,
    "edge_count"  INTEGER NOT NULL,
    "built_at"    TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expires_at"  TIMESTAMPTZ NOT NULL,

    CONSTRAINT "graph_snapshot_caches_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX IF NOT EXISTS "graph_snapshot_caches_case_id_key"
    ON "graph_snapshot_caches"("case_id");

ALTER TABLE "graph_snapshot_caches"
    DROP CONSTRAINT IF EXISTS "graph_snapshot_caches_case_id_fkey";
ALTER TABLE "graph_snapshot_caches"
    ADD CONSTRAINT "graph_snapshot_caches_case_id_fkey"
    FOREIGN KEY ("case_id") REFERENCES "cases"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;

-- ================================================================
-- 8. investigation_recommendations
-- ================================================================

CREATE TABLE IF NOT EXISTS "investigation_recommendations" (
    "id"          UUID NOT NULL DEFAULT gen_random_uuid(),
    "case_id"     UUID NOT NULL,
    "title"       TEXT NOT NULL,
    "description" TEXT,
    "category"    TEXT NOT NULL,
    "priority"    TEXT NOT NULL DEFAULT 'MEDIUM',
    "status"      TEXT NOT NULL DEFAULT 'PENDING',
    "metadata"    JSONB,
    "created_at"  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at"  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "investigation_recommendations_pkey" PRIMARY KEY ("id")
);

CREATE INDEX IF NOT EXISTS "investigation_recommendations_case_id_status_idx"
    ON "investigation_recommendations"("case_id", "status");

ALTER TABLE "investigation_recommendations"
    DROP CONSTRAINT IF EXISTS "investigation_recommendations_case_id_fkey";
ALTER TABLE "investigation_recommendations"
    ADD CONSTRAINT "investigation_recommendations_case_id_fkey"
    FOREIGN KEY ("case_id") REFERENCES "cases"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
