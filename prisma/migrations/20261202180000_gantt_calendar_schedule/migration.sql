-- CreateEnum
CREATE TYPE "ScheduleMode" AS ENUM ('AUTO', 'MANUAL');

-- AlterTable WbsItem: schedule fields
ALTER TABLE "WbsItem" ADD COLUMN "startDate" TIMESTAMP(3),
ADD COLUMN "endDate" TIMESTAMP(3),
ADD COLUMN "durationDays" INTEGER,
ADD COLUMN "scheduleMode" "ScheduleMode" NOT NULL DEFAULT 'MANUAL',
ADD COLUMN "percentComplete" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN "assigneeName" TEXT,
ADD COLUMN "teamId" TEXT;

-- AlterTable MilestoneDependency: lag/lead
ALTER TABLE "MilestoneDependency" ADD COLUMN "lagDays" INTEGER NOT NULL DEFAULT 0;

-- AlterTable RiskRegisterEntry: due date
ALTER TABLE "RiskRegisterEntry" ADD COLUMN "dueDate" TIMESTAMP(3);

-- AlterTable IssueLogEntry: due date
ALTER TABLE "IssueLogEntry" ADD COLUMN "dueDate" TIMESTAMP(3);

-- CreateTable WbsDependency
CREATE TABLE "WbsDependency" (
    "id" TEXT NOT NULL,
    "wbsItemId" TEXT NOT NULL,
    "dependsOnId" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'FS',
    "lagDays" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "WbsDependency_pkey" PRIMARY KEY ("id")
);

-- CreateTable ScheduleMeeting
CREATE TABLE "ScheduleMeeting" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "startAt" TIMESTAMP(3) NOT NULL,
    "endAt" TIMESTAMP(3),
    "location" TEXT,
    "owner" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ScheduleMeeting_pkey" PRIMARY KEY ("id")
);

-- CreateTable SavedScheduleView
CREATE TABLE "SavedScheduleView" (
    "id" TEXT NOT NULL,
    "projectId" TEXT,
    "name" TEXT NOT NULL,
    "lens" TEXT NOT NULL DEFAULT 'both',
    "filters" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SavedScheduleView_pkey" PRIMARY KEY ("id")
);

-- Indexes
CREATE INDEX "WbsItem_teamId_idx" ON "WbsItem"("teamId");
CREATE INDEX "WbsItem_startDate_endDate_idx" ON "WbsItem"("startDate", "endDate");
CREATE INDEX "RiskRegisterEntry_dueDate_idx" ON "RiskRegisterEntry"("dueDate");
CREATE INDEX "IssueLogEntry_dueDate_idx" ON "IssueLogEntry"("dueDate");
CREATE UNIQUE INDEX "WbsDependency_wbsItemId_dependsOnId_key" ON "WbsDependency"("wbsItemId", "dependsOnId");
CREATE INDEX "WbsDependency_dependsOnId_idx" ON "WbsDependency"("dependsOnId");
CREATE INDEX "ScheduleMeeting_projectId_startAt_idx" ON "ScheduleMeeting"("projectId", "startAt");
CREATE INDEX "SavedScheduleView_projectId_idx" ON "SavedScheduleView"("projectId");

-- FKs
ALTER TABLE "WbsItem" ADD CONSTRAINT "WbsItem_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "WbsDependency" ADD CONSTRAINT "WbsDependency_wbsItemId_fkey" FOREIGN KEY ("wbsItemId") REFERENCES "WbsItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "WbsDependency" ADD CONSTRAINT "WbsDependency_dependsOnId_fkey" FOREIGN KEY ("dependsOnId") REFERENCES "WbsItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ScheduleMeeting" ADD CONSTRAINT "ScheduleMeeting_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "SavedScheduleView" ADD CONSTRAINT "SavedScheduleView_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
