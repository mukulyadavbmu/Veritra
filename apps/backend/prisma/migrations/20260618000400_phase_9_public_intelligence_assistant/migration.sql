ALTER TYPE "TimelineEventType" ADD VALUE IF NOT EXISTS 'PUBLIC_INTELLIGENCE_SEARCHED';
ALTER TYPE "TimelineEventType" ADD VALUE IF NOT EXISTS 'PUBLIC_INTELLIGENCE_REVIEWED';
ALTER TYPE "TimelineEventType" ADD VALUE IF NOT EXISTS 'PUBLIC_INTELLIGENCE_REPORT_GENERATED';

ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'PUBLIC_INTELLIGENCE_SEARCHED';
ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'PUBLIC_INTELLIGENCE_REVIEWED';
ALTER TYPE "AuditActionType" ADD VALUE IF NOT EXISTS 'PUBLIC_INTELLIGENCE_REPORT_GENERATED';

CREATE TYPE "PublicIntelligenceSourceType" AS ENUM (
  'PUBLIC_NEWS_MENTION',
  'PUBLIC_COURT_MENTION',
  'PUBLIC_REGISTRY',
  'PUBLIC_DIRECTORY',
  'PUBLIC_DOCUMENT'
);

CREATE TYPE "PublicIntelligenceResultStatus" AS ENUM (
  'PENDING_REVIEW',
  'APPROVED',
  'REJECTED'
);

CREATE TYPE "PublicIntelligenceReportStatus" AS ENUM (
  'DRAFT',
  'OFFICER_REVIEWED',
  'ATTACHED_TO_CASE'
);

CREATE TABLE "public_intelligence_searches" (
  "id" UUID NOT NULL,
  "case_id" UUID,
  "searched_by_id" UUID NOT NULL,
  "name" TEXT,
  "phone_number" TEXT,
  "email" TEXT,
  "username" TEXT,
  "vehicle_number" TEXT,
  "alias" TEXT,
  "location" TEXT,
  "searched_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "public_intelligence_searches_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "public_intelligence_results" (
  "id" UUID NOT NULL,
  "search_id" UUID NOT NULL,
  "source_name" TEXT NOT NULL,
  "source_url" TEXT NOT NULL,
  "source_type" "PublicIntelligenceSourceType" NOT NULL,
  "retrieved_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "confidence_score" DOUBLE PRECISION NOT NULL,
  "title" TEXT,
  "summary" TEXT,
  "extracted_entities" JSONB,
  "match_confidence" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "match_reasons" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "conflicting_signals" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "review_status" "PublicIntelligenceResultStatus" NOT NULL DEFAULT 'PENDING_REVIEW',
  "reviewed_by_id" UUID,
  "reviewed_at" TIMESTAMP(3),
  "review_notes" TEXT,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT "public_intelligence_results_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "public_intelligence_reports" (
  "id" UUID NOT NULL,
  "case_id" UUID,
  "search_id" UUID NOT NULL,
  "generated_by_id" UUID NOT NULL,
  "generated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "status" "PublicIntelligenceReportStatus" NOT NULL DEFAULT 'DRAFT',
  "person_summary" JSONB NOT NULL,
  "known_aliases" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "connected_entities" JSONB NOT NULL,
  "related_cases" JSONB NOT NULL,
  "public_mentions" JSONB NOT NULL,
  "confidence_notes" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
  "sources_used" JSONB NOT NULL,
  "confidence_scores" JSONB NOT NULL,
  "officer_review_status" "PublicIntelligenceReportStatus" NOT NULL DEFAULT 'DRAFT',
  "attached_at" TIMESTAMP(3),

  CONSTRAINT "public_intelligence_reports_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "public_intelligence_searches_case_id_searched_at_idx" ON "public_intelligence_searches"("case_id", "searched_at");
CREATE INDEX "public_intelligence_searches_searched_by_id_searched_at_idx" ON "public_intelligence_searches"("searched_by_id", "searched_at");
CREATE INDEX "public_intelligence_results_search_id_review_status_idx" ON "public_intelligence_results"("search_id", "review_status");
CREATE INDEX "public_intelligence_results_source_type_idx" ON "public_intelligence_results"("source_type");
CREATE INDEX "public_intelligence_results_confidence_score_idx" ON "public_intelligence_results"("confidence_score");
CREATE INDEX "public_intelligence_reports_case_id_generated_at_idx" ON "public_intelligence_reports"("case_id", "generated_at");
CREATE INDEX "public_intelligence_reports_search_id_idx" ON "public_intelligence_reports"("search_id");
CREATE INDEX "public_intelligence_reports_status_idx" ON "public_intelligence_reports"("status");

ALTER TABLE "public_intelligence_searches"
  ADD CONSTRAINT "public_intelligence_searches_case_id_fkey"
  FOREIGN KEY ("case_id") REFERENCES "cases"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "public_intelligence_searches"
  ADD CONSTRAINT "public_intelligence_searches_searched_by_id_fkey"
  FOREIGN KEY ("searched_by_id") REFERENCES "users"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "public_intelligence_results"
  ADD CONSTRAINT "public_intelligence_results_search_id_fkey"
  FOREIGN KEY ("search_id") REFERENCES "public_intelligence_searches"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "public_intelligence_results"
  ADD CONSTRAINT "public_intelligence_results_reviewed_by_id_fkey"
  FOREIGN KEY ("reviewed_by_id") REFERENCES "users"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "public_intelligence_reports"
  ADD CONSTRAINT "public_intelligence_reports_case_id_fkey"
  FOREIGN KEY ("case_id") REFERENCES "cases"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "public_intelligence_reports"
  ADD CONSTRAINT "public_intelligence_reports_search_id_fkey"
  FOREIGN KEY ("search_id") REFERENCES "public_intelligence_searches"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "public_intelligence_reports"
  ADD CONSTRAINT "public_intelligence_reports_generated_by_id_fkey"
  FOREIGN KEY ("generated_by_id") REFERENCES "users"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
