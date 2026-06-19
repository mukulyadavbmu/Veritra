CREATE TYPE "AnalyticsArea" AS ENUM ('OVERVIEW', 'CASES', 'OFFICERS', 'INVESTIGATIONS', 'CRIME');
CREATE TYPE "AnalyticsJobStatus" AS ENUM ('QUEUED', 'RUNNING', 'COMPLETED', 'FAILED');

CREATE TABLE "analytics_snapshots" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "area" "AnalyticsArea" NOT NULL,
  "metrics" JSONB NOT NULL,
  "generated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "analytics_snapshots_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "analytics_jobs" (
  "id" UUID NOT NULL DEFAULT gen_random_uuid(),
  "area" "AnalyticsArea" NOT NULL,
  "status" "AnalyticsJobStatus" NOT NULL DEFAULT 'QUEUED',
  "started_at" TIMESTAMP(3),
  "completed_at" TIMESTAMP(3),
  "error" TEXT,
  "metadata" JSONB,
  "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "analytics_jobs_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "analytics_snapshots_area_generated_at_idx" ON "analytics_snapshots"("area", "generated_at");
CREATE INDEX "analytics_jobs_area_status_idx" ON "analytics_jobs"("area", "status");
