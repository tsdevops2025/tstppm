-- Teams, skills, WBS, and nine PMBOK knowledge-area models

-- Enums
CREATE TYPE "ChangeRequestStatus" AS ENUM ('DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED', 'IMPLEMENTED');
CREATE TYPE "BaselineKind" AS ENUM ('SCOPE', 'SCHEDULE', 'COST');
CREATE TYPE "RaciType" AS ENUM ('R', 'A', 'C', 'I');
CREATE TYPE "ProbImpact" AS ENUM ('LOW', 'MEDIUM', 'HIGH');
CREATE TYPE "RiskStatus" AS ENUM ('OPEN', 'MITIGATING', 'CLOSED', 'ACCEPTED');
CREATE TYPE "IssueLogStatus" AS ENUM ('OPEN', 'IN_PROGRESS', 'BLOCKED', 'RESOLVED', 'CLOSED');

-- Skills catalog
CREATE TABLE "Skill" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Skill_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Skill_name_key" ON "Skill"("name");

CREATE TABLE "StakeholderSkill" (
    "id" TEXT NOT NULL,
    "stakeholderId" TEXT NOT NULL,
    "skillId" TEXT NOT NULL,
    "level" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "StakeholderSkill_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "StakeholderSkill_stakeholderId_skillId_key" ON "StakeholderSkill"("stakeholderId", "skillId");
CREATE INDEX "StakeholderSkill_skillId_idx" ON "StakeholderSkill"("skillId");

CREATE TABLE "ProjectSkill" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "skillId" TEXT NOT NULL,
    "required" BOOLEAN NOT NULL DEFAULT true,
    "source" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ProjectSkill_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ProjectSkill_projectId_skillId_key" ON "ProjectSkill"("projectId", "skillId");
CREATE INDEX "ProjectSkill_skillId_idx" ON "ProjectSkill"("skillId");

CREATE TABLE "Team" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Team_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "Team_projectId_name_key" ON "Team"("projectId", "name");
CREATE INDEX "Team_projectId_idx" ON "Team"("projectId");

CREATE TABLE "TeamMember" (
    "id" TEXT NOT NULL,
    "teamId" TEXT NOT NULL,
    "stakeholderId" TEXT NOT NULL,
    "roleTitle" TEXT,
    "allocationPct" INTEGER NOT NULL DEFAULT 100,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "TeamMember_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "TeamMember_teamId_stakeholderId_key" ON "TeamMember"("teamId", "stakeholderId");
CREATE INDEX "TeamMember_stakeholderId_idx" ON "TeamMember"("stakeholderId");

-- Governance
CREATE TABLE "ProjectCharter" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "purpose" TEXT,
    "objectives" TEXT,
    "successCriteria" TEXT,
    "highLevelScope" TEXT,
    "assumptions" TEXT,
    "constraints" TEXT,
    "sponsorName" TEXT,
    "approvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ProjectCharter_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ProjectCharter_projectId_key" ON "ProjectCharter"("projectId");

CREATE TABLE "ChangeRequest" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "rationale" TEXT,
    "impactScope" TEXT,
    "impactSchedule" TEXT,
    "impactCost" TEXT,
    "status" "ChangeRequestStatus" NOT NULL DEFAULT 'DRAFT',
    "decidedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ChangeRequest_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "ChangeRequest_projectId_number_key" ON "ChangeRequest"("projectId", "number");
CREATE INDEX "ChangeRequest_projectId_status_idx" ON "ChangeRequest"("projectId", "status");

CREATE TABLE "DecisionLogEntry" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "decision" TEXT NOT NULL,
    "context" TEXT,
    "decidedBy" TEXT,
    "decidedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "DecisionLogEntry_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "DecisionLogEntry_projectId_idx" ON "DecisionLogEntry"("projectId");

CREATE TABLE "EscalationMatrixEntry" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "level" INTEGER NOT NULL DEFAULT 1,
    "trigger" TEXT NOT NULL,
    "ownerRole" TEXT,
    "contactName" TEXT,
    "contactEmail" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "EscalationMatrixEntry_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "EscalationMatrixEntry_projectId_idx" ON "EscalationMatrixEntry"("projectId");

-- Milestones (created before WbsItem due to FK)
CREATE TABLE "Milestone" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "targetDate" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'planned',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Milestone_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Milestone_projectId_idx" ON "Milestone"("projectId");

CREATE TABLE "MilestoneDependency" (
    "id" TEXT NOT NULL,
    "milestoneId" TEXT NOT NULL,
    "dependsOnId" TEXT NOT NULL,
    "type" TEXT NOT NULL DEFAULT 'FS',
    CONSTRAINT "MilestoneDependency_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "MilestoneDependency_milestoneId_dependsOnId_key" ON "MilestoneDependency"("milestoneId", "dependsOnId");

-- Scope / WBS
CREATE TABLE "WbsItem" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "parentId" TEXT,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "dictionaryDef" TEXT,
    "acceptanceCriteria" TEXT,
    "responsibleRole" TEXT,
    "changeRequestId" TEXT,
    "milestoneId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "WbsItem_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "WbsItem_projectId_code_key" ON "WbsItem"("projectId", "code");
CREATE INDEX "WbsItem_projectId_parentId_idx" ON "WbsItem"("projectId", "parentId");
CREATE INDEX "WbsItem_changeRequestId_idx" ON "WbsItem"("changeRequestId");
CREATE INDEX "WbsItem_milestoneId_idx" ON "WbsItem"("milestoneId");

CREATE TABLE "Requirement" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "wbsItemId" TEXT,
    "code" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "priority" TEXT NOT NULL DEFAULT 'MEDIUM',
    "status" TEXT NOT NULL DEFAULT 'proposed',
    "source" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Requirement_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "Requirement_projectId_idx" ON "Requirement"("projectId");
CREATE INDEX "Requirement_wbsItemId_idx" ON "Requirement"("wbsItemId");

CREATE TABLE "AcceptanceSignoff" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "deliverable" TEXT,
    "criteria" TEXT,
    "signedBy" TEXT,
    "signedAt" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'pending',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AcceptanceSignoff_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "AcceptanceSignoff_projectId_idx" ON "AcceptanceSignoff"("projectId");

CREATE TABLE "ProjectBaseline" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "kind" "BaselineKind" NOT NULL,
    "name" TEXT NOT NULL,
    "snapshot" JSONB,
    "locked" BOOLEAN NOT NULL DEFAULT false,
    "lockedAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ProjectBaseline_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "ProjectBaseline_projectId_kind_idx" ON "ProjectBaseline"("projectId", "kind");

-- Cost
CREATE TABLE "BudgetLine" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "wbsItemId" TEXT,
    "category" TEXT,
    "name" TEXT NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "BudgetLine_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "BudgetLine_projectId_idx" ON "BudgetLine"("projectId");
CREATE INDEX "BudgetLine_wbsItemId_idx" ON "BudgetLine"("wbsItemId");

CREATE TABLE "ExpenseEntry" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "amount" DECIMAL(14,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "spentOn" TIMESTAMP(3),
    "category" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ExpenseEntry_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "ExpenseEntry_projectId_idx" ON "ExpenseEntry"("projectId");

CREATE TABLE "InvoiceLogEntry" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "vendorName" TEXT,
    "invoiceNo" TEXT,
    "amount" DECIMAL(14,2) NOT NULL,
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "status" TEXT NOT NULL DEFAULT 'logged',
    "dueDate" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "InvoiceLogEntry_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "InvoiceLogEntry_projectId_idx" ON "InvoiceLogEntry"("projectId");

-- Quality
CREATE TABLE "DodChecklist" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "DodChecklist_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "DodChecklist_projectId_idx" ON "DodChecklist"("projectId");

CREATE TABLE "DodChecklistItem" (
    "id" TEXT NOT NULL,
    "checklistId" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "done" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "DodChecklistItem_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "DodChecklistItem_checklistId_idx" ON "DodChecklistItem"("checklistId");

CREATE TABLE "QaTestLog" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "result" TEXT NOT NULL DEFAULT 'pending',
    "executedAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "QaTestLog_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "QaTestLog_projectId_idx" ON "QaTestLog"("projectId");

CREATE TABLE "AuditStub" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "findings" TEXT,
    "auditedAt" TIMESTAMP(3),
    "status" TEXT NOT NULL DEFAULT 'planned',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "AuditStub_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "AuditStub_projectId_idx" ON "AuditStub"("projectId");

-- Resources extras
CREATE TABLE "RaciEntry" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "activity" TEXT NOT NULL,
    "roleOrPerson" TEXT NOT NULL,
    "raci" "RaciType" NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "RaciEntry_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "RaciEntry_projectId_idx" ON "RaciEntry"("projectId");

CREATE TABLE "CapacityStub" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "personName" TEXT NOT NULL,
    "weekLabel" TEXT,
    "availableHrs" DOUBLE PRECISION NOT NULL DEFAULT 40,
    "allocatedHrs" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "CapacityStub_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "CapacityStub_projectId_idx" ON "CapacityStub"("projectId");

CREATE TABLE "OnboardingChecklistItem" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "text" TEXT NOT NULL,
    "done" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "OnboardingChecklistItem_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "OnboardingChecklistItem_projectId_idx" ON "OnboardingChecklistItem"("projectId");

-- Communications
CREATE TABLE "CommsPlanEntry" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "audience" TEXT NOT NULL,
    "message" TEXT,
    "channel" TEXT,
    "frequency" TEXT,
    "owner" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "CommsPlanEntry_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "CommsPlanEntry_projectId_idx" ON "CommsPlanEntry"("projectId");

CREATE TABLE "WeeklyStatusStub" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "weekLabel" TEXT NOT NULL,
    "summary" TEXT,
    "accomplishments" TEXT,
    "plans" TEXT,
    "blockers" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "WeeklyStatusStub_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "WeeklyStatusStub_projectId_idx" ON "WeeklyStatusStub"("projectId");

-- Risk & Issues
CREATE TABLE "RiskRegisterEntry" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "probability" "ProbImpact" NOT NULL DEFAULT 'MEDIUM',
    "impact" "ProbImpact" NOT NULL DEFAULT 'MEDIUM',
    "mitigation" TEXT,
    "owner" TEXT,
    "status" "RiskStatus" NOT NULL DEFAULT 'OPEN',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "RiskRegisterEntry_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "RiskRegisterEntry_projectId_status_idx" ON "RiskRegisterEntry"("projectId", "status");

CREATE TABLE "IssueLogEntry" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" "IssueLogStatus" NOT NULL DEFAULT 'OPEN',
    "severity" "ProbImpact" NOT NULL DEFAULT 'MEDIUM',
    "owner" TEXT,
    "riskId" TEXT,
    "wbsItemId" TEXT,
    "milestoneId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "IssueLogEntry_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "IssueLogEntry_projectId_status_idx" ON "IssueLogEntry"("projectId", "status");
CREATE INDEX "IssueLogEntry_riskId_idx" ON "IssueLogEntry"("riskId");

-- Procurement
CREATE TABLE "ProjectVendor" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "contact" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ProjectVendor_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "ProjectVendor_projectId_idx" ON "ProjectVendor"("projectId");

CREATE TABLE "StatementOfWork" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "vendorId" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "status" TEXT NOT NULL DEFAULT 'draft',
    "startDate" TIMESTAMP(3),
    "endDate" TIMESTAMP(3),
    "value" DECIMAL(14,2),
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "StatementOfWork_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "StatementOfWork_projectId_idx" ON "StatementOfWork"("projectId");
CREATE INDEX "StatementOfWork_vendorId_idx" ON "StatementOfWork"("vendorId");

CREATE TABLE "PurchaseOrderStub" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "vendorId" TEXT,
    "poNumber" TEXT,
    "description" TEXT,
    "amount" DECIMAL(14,2),
    "currency" TEXT NOT NULL DEFAULT 'USD',
    "status" TEXT NOT NULL DEFAULT 'draft',
    "deliveredAt" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "PurchaseOrderStub_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "PurchaseOrderStub_projectId_idx" ON "PurchaseOrderStub"("projectId");
CREATE INDEX "PurchaseOrderStub_vendorId_idx" ON "PurchaseOrderStub"("vendorId");

-- Documents + cross links
CREATE TABLE "ProjectDocument" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT,
    "url" TEXT,
    "checklist" BOOLEAN NOT NULL DEFAULT false,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "ProjectDocument_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "ProjectDocument_projectId_idx" ON "ProjectDocument"("projectId");

CREATE TABLE "CrossLink" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "fromType" TEXT NOT NULL,
    "fromId" TEXT NOT NULL,
    "toType" TEXT NOT NULL,
    "toId" TEXT NOT NULL,
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CrossLink_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX "CrossLink_projectId_fromType_fromId_toType_toId_key" ON "CrossLink"("projectId", "fromType", "fromId", "toType", "toId");
CREATE INDEX "CrossLink_projectId_idx" ON "CrossLink"("projectId");

-- Issue.wbsItemId
ALTER TABLE "Issue" ADD COLUMN "wbsItemId" TEXT;
CREATE INDEX "Issue_wbsItemId_idx" ON "Issue"("wbsItemId");

-- Foreign keys
ALTER TABLE "StakeholderSkill" ADD CONSTRAINT "StakeholderSkill_stakeholderId_fkey" FOREIGN KEY ("stakeholderId") REFERENCES "Stakeholder"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "StakeholderSkill" ADD CONSTRAINT "StakeholderSkill_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skill"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProjectSkill" ADD CONSTRAINT "ProjectSkill_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProjectSkill" ADD CONSTRAINT "ProjectSkill_skillId_fkey" FOREIGN KEY ("skillId") REFERENCES "Skill"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Team" ADD CONSTRAINT "Team_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TeamMember" ADD CONSTRAINT "TeamMember_teamId_fkey" FOREIGN KEY ("teamId") REFERENCES "Team"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "TeamMember" ADD CONSTRAINT "TeamMember_stakeholderId_fkey" FOREIGN KEY ("stakeholderId") REFERENCES "Stakeholder"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProjectCharter" ADD CONSTRAINT "ProjectCharter_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ChangeRequest" ADD CONSTRAINT "ChangeRequest_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DecisionLogEntry" ADD CONSTRAINT "DecisionLogEntry_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "EscalationMatrixEntry" ADD CONSTRAINT "EscalationMatrixEntry_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Milestone" ADD CONSTRAINT "Milestone_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MilestoneDependency" ADD CONSTRAINT "MilestoneDependency_milestoneId_fkey" FOREIGN KEY ("milestoneId") REFERENCES "Milestone"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "MilestoneDependency" ADD CONSTRAINT "MilestoneDependency_dependsOnId_fkey" FOREIGN KEY ("dependsOnId") REFERENCES "Milestone"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "WbsItem" ADD CONSTRAINT "WbsItem_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "WbsItem" ADD CONSTRAINT "WbsItem_parentId_fkey" FOREIGN KEY ("parentId") REFERENCES "WbsItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "WbsItem" ADD CONSTRAINT "WbsItem_changeRequestId_fkey" FOREIGN KEY ("changeRequestId") REFERENCES "ChangeRequest"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "WbsItem" ADD CONSTRAINT "WbsItem_milestoneId_fkey" FOREIGN KEY ("milestoneId") REFERENCES "Milestone"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Requirement" ADD CONSTRAINT "Requirement_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Requirement" ADD CONSTRAINT "Requirement_wbsItemId_fkey" FOREIGN KEY ("wbsItemId") REFERENCES "WbsItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "AcceptanceSignoff" ADD CONSTRAINT "AcceptanceSignoff_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "ProjectBaseline" ADD CONSTRAINT "ProjectBaseline_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "BudgetLine" ADD CONSTRAINT "BudgetLine_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "BudgetLine" ADD CONSTRAINT "BudgetLine_wbsItemId_fkey" FOREIGN KEY ("wbsItemId") REFERENCES "WbsItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ExpenseEntry" ADD CONSTRAINT "ExpenseEntry_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "InvoiceLogEntry" ADD CONSTRAINT "InvoiceLogEntry_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DodChecklist" ADD CONSTRAINT "DodChecklist_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "DodChecklistItem" ADD CONSTRAINT "DodChecklistItem_checklistId_fkey" FOREIGN KEY ("checklistId") REFERENCES "DodChecklist"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "QaTestLog" ADD CONSTRAINT "QaTestLog_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AuditStub" ADD CONSTRAINT "AuditStub_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RaciEntry" ADD CONSTRAINT "RaciEntry_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CapacityStub" ADD CONSTRAINT "CapacityStub_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "OnboardingChecklistItem" ADD CONSTRAINT "OnboardingChecklistItem_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CommsPlanEntry" ADD CONSTRAINT "CommsPlanEntry_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "WeeklyStatusStub" ADD CONSTRAINT "WeeklyStatusStub_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "RiskRegisterEntry" ADD CONSTRAINT "RiskRegisterEntry_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "IssueLogEntry" ADD CONSTRAINT "IssueLogEntry_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "IssueLogEntry" ADD CONSTRAINT "IssueLogEntry_riskId_fkey" FOREIGN KEY ("riskId") REFERENCES "RiskRegisterEntry"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ProjectVendor" ADD CONSTRAINT "ProjectVendor_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "StatementOfWork" ADD CONSTRAINT "StatementOfWork_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "StatementOfWork" ADD CONSTRAINT "StatementOfWork_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES "ProjectVendor"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "PurchaseOrderStub" ADD CONSTRAINT "PurchaseOrderStub_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "PurchaseOrderStub" ADD CONSTRAINT "PurchaseOrderStub_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES "ProjectVendor"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ProjectDocument" ADD CONSTRAINT "ProjectDocument_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "CrossLink" ADD CONSTRAINT "CrossLink_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Issue" ADD CONSTRAINT "Issue_wbsItemId_fkey" FOREIGN KEY ("wbsItemId") REFERENCES "WbsItem"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Seed common skills
INSERT INTO "Skill" ("id", "name", "description", "createdAt", "updatedAt") VALUES
  ('skill_pm', 'Project Management', 'Planning, control, and stakeholder leadership', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('skill_ba', 'Business Analysis', 'Requirements elicitation and process analysis', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('skill_dev', 'Software Development', 'Application design and implementation', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('skill_qa', 'Quality Assurance', 'Testing and quality control', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('skill_infra', 'Infrastructure', 'Cloud, networking, and operations', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('skill_sec', 'Security', 'InfoSec and compliance', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('skill_ux', 'UX Design', 'User research and interface design', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  ('skill_data', 'Data Engineering', 'Pipelines, warehouses, and analytics', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("id") DO NOTHING;
