-- Analytics: dashboards, widgets, snapshots, digest stubs

CREATE TYPE "DashboardScope" AS ENUM ('GLOBAL', 'PORTFOLIO', 'PROJECT');
CREATE TYPE "DashboardRoleTemplate" AS ENUM ('EXEC', 'PM', 'TEAM_LEAD', 'CUSTOM');
CREATE TYPE "WidgetType" AS ENUM (
  'RAG_HEALTH',
  'CR_BASELINE_DRIFT',
  'WBS_COMPLETION',
  'BURN_CHART',
  'CFD',
  'EVM',
  'MILESTONE_COUNTDOWN',
  'BUDGET_ACTUALS',
  'VENDOR_SPEND',
  'RISK_HEATMAP',
  'ISSUE_AGING',
  'WORKLOAD_HEATMAP',
  'NARRATIVE',
  'VELOCITY'
);
CREATE TYPE "DigestCadence" AS ENUM ('DAILY', 'WEEKLY', 'MONTHLY');
CREATE TYPE "DigestChannel" AS ENUM ('EMAIL', 'PDF', 'CSV');

CREATE TABLE "Dashboard" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "scope" "DashboardScope" NOT NULL DEFAULT 'PROJECT',
    "projectId" TEXT,
    "portfolioId" TEXT,
    "roleTemplate" "DashboardRoleTemplate" NOT NULL DEFAULT 'CUSTOM',
    "isTemplate" BOOLEAN NOT NULL DEFAULT false,
    "layoutCols" INTEGER NOT NULL DEFAULT 12,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Dashboard_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "DashboardWidget" (
    "id" TEXT NOT NULL,
    "dashboardId" TEXT NOT NULL,
    "widgetType" "WidgetType" NOT NULL,
    "title" TEXT NOT NULL,
    "groupKey" TEXT,
    "x" INTEGER NOT NULL DEFAULT 1,
    "y" INTEGER NOT NULL DEFAULT 1,
    "w" INTEGER NOT NULL DEFAULT 4,
    "h" INTEGER NOT NULL DEFAULT 3,
    "config" JSONB,
    "narrative" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "DashboardWidget_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "DashboardSnapshot" (
    "id" TEXT NOT NULL,
    "dashboardId" TEXT NOT NULL,
    "label" TEXT,
    "capturedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "payload" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "DashboardSnapshot_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "DashboardDigest" (
    "id" TEXT NOT NULL,
    "dashboardId" TEXT NOT NULL,
    "cadence" "DigestCadence" NOT NULL DEFAULT 'WEEKLY',
    "channel" "DigestChannel" NOT NULL DEFAULT 'EMAIL',
    "target" TEXT,
    "enabled" BOOLEAN NOT NULL DEFAULT false,
    "lastRunAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "DashboardDigest_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "Dashboard_projectId_idx" ON "Dashboard"("projectId");
CREATE INDEX "Dashboard_portfolioId_idx" ON "Dashboard"("portfolioId");
CREATE INDEX "Dashboard_scope_isTemplate_idx" ON "Dashboard"("scope", "isTemplate");
CREATE INDEX "Dashboard_roleTemplate_idx" ON "Dashboard"("roleTemplate");

CREATE INDEX "DashboardWidget_dashboardId_sortOrder_idx" ON "DashboardWidget"("dashboardId", "sortOrder");
CREATE INDEX "DashboardWidget_widgetType_idx" ON "DashboardWidget"("widgetType");

CREATE INDEX "DashboardSnapshot_dashboardId_capturedAt_idx" ON "DashboardSnapshot"("dashboardId", "capturedAt");
CREATE INDEX "DashboardDigest_dashboardId_idx" ON "DashboardDigest"("dashboardId");

ALTER TABLE "Dashboard" ADD CONSTRAINT "Dashboard_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Dashboard" ADD CONSTRAINT "Dashboard_portfolioId_fkey" FOREIGN KEY ("portfolioId") REFERENCES "Portfolio"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DashboardWidget" ADD CONSTRAINT "DashboardWidget_dashboardId_fkey" FOREIGN KEY ("dashboardId") REFERENCES "Dashboard"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DashboardSnapshot" ADD CONSTRAINT "DashboardSnapshot_dashboardId_fkey" FOREIGN KEY ("dashboardId") REFERENCES "Dashboard"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DashboardDigest" ADD CONSTRAINT "DashboardDigest_dashboardId_fkey" FOREIGN KEY ("dashboardId") REFERENCES "Dashboard"("id") ON DELETE CASCADE ON UPDATE CASCADE;
