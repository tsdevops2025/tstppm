import {
  acceptanceBodySchema,
  auditBodySchema,
  budgetLineBodySchema,
  capacityBodySchema,
  changeRequestBodySchema,
  commsPlanBodySchema,
  decisionBodySchema,
  documentBodySchema,
  emptyToNull,
  escalationBodySchema,
  expenseBodySchema,
  invoiceBodySchema,
  issueLogBodySchema,
  milestoneBodySchema,
  onboardingBodySchema,
  parseOptionalDate,
  qaTestBodySchema,
  raciBodySchema,
  requirementBodySchema,
  riskBodySchema,
  vendorBodySchema,
  weeklyStatusBodySchema,
} from "@/lib/pmbok";
import { prisma } from "@/lib/prisma";
import type { z } from "zod";

type RegisterKind =
  | "change-requests"
  | "decisions"
  | "escalations"
  | "requirements"
  | "acceptance"
  | "milestones"
  | "budget-lines"
  | "expenses"
  | "invoices"
  | "qa-tests"
  | "audits"
  | "raci"
  | "capacity"
  | "onboarding"
  | "comms-plan"
  | "weekly-status"
  | "risks"
  | "issue-logs"
  | "vendors"
  | "documents";

export const REGISTER_KINDS: RegisterKind[] = [
  "change-requests",
  "decisions",
  "escalations",
  "requirements",
  "acceptance",
  "milestones",
  "budget-lines",
  "expenses",
  "invoices",
  "qa-tests",
  "audits",
  "raci",
  "capacity",
  "onboarding",
  "comms-plan",
  "weekly-status",
  "risks",
  "issue-logs",
  "vendors",
  "documents",
];

export function isRegisterKind(value: string): value is RegisterKind {
  return (REGISTER_KINDS as string[]).includes(value);
}

type SchemaMap = Record<RegisterKind, z.ZodType>;

const schemas: SchemaMap = {
  "change-requests": changeRequestBodySchema,
  decisions: decisionBodySchema,
  escalations: escalationBodySchema,
  requirements: requirementBodySchema,
  acceptance: acceptanceBodySchema,
  milestones: milestoneBodySchema,
  "budget-lines": budgetLineBodySchema,
  expenses: expenseBodySchema,
  invoices: invoiceBodySchema,
  "qa-tests": qaTestBodySchema,
  audits: auditBodySchema,
  raci: raciBodySchema,
  capacity: capacityBodySchema,
  onboarding: onboardingBodySchema,
  "comms-plan": commsPlanBodySchema,
  "weekly-status": weeklyStatusBodySchema,
  risks: riskBodySchema,
  "issue-logs": issueLogBodySchema,
  vendors: vendorBodySchema,
  documents: documentBodySchema,
};

export function getRegisterSchema(kind: RegisterKind) {
  return schemas[kind];
}

export async function listRegister(kind: RegisterKind, projectId: string) {
  switch (kind) {
    case "change-requests":
      return prisma.changeRequest.findMany({
        where: { projectId },
        orderBy: { number: "asc" },
      });
    case "decisions":
      return prisma.decisionLogEntry.findMany({
        where: { projectId },
        orderBy: { decidedAt: "desc" },
      });
    case "escalations":
      return prisma.escalationMatrixEntry.findMany({
        where: { projectId },
        orderBy: [{ level: "asc" }, { createdAt: "asc" }],
      });
    case "requirements":
      return prisma.requirement.findMany({
        where: { projectId },
        orderBy: { createdAt: "asc" },
        include: { wbsItem: { select: { id: true, code: true, name: true } } },
      });
    case "acceptance":
      return prisma.acceptanceSignoff.findMany({
        where: { projectId },
        orderBy: { createdAt: "desc" },
      });
    case "milestones":
      return prisma.milestone.findMany({
        where: { projectId },
        orderBy: { targetDate: "asc" },
        include: {
          dependsOn: true,
          wbsItems: { select: { id: true, code: true, name: true } },
        },
      });
    case "budget-lines":
      return prisma.budgetLine.findMany({
        where: { projectId },
        orderBy: { createdAt: "asc" },
        include: { wbsItem: { select: { id: true, code: true, name: true } } },
      });
    case "expenses":
      return prisma.expenseEntry.findMany({
        where: { projectId },
        orderBy: { createdAt: "desc" },
      });
    case "invoices":
      return prisma.invoiceLogEntry.findMany({
        where: { projectId },
        orderBy: { createdAt: "desc" },
      });
    case "qa-tests":
      return prisma.qaTestLog.findMany({
        where: { projectId },
        orderBy: { createdAt: "desc" },
      });
    case "audits":
      return prisma.auditStub.findMany({
        where: { projectId },
        orderBy: { createdAt: "desc" },
      });
    case "raci":
      return prisma.raciEntry.findMany({
        where: { projectId },
        orderBy: { createdAt: "asc" },
      });
    case "capacity":
      return prisma.capacityStub.findMany({
        where: { projectId },
        orderBy: { createdAt: "asc" },
      });
    case "onboarding":
      return prisma.onboardingChecklistItem.findMany({
        where: { projectId },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      });
    case "comms-plan":
      return prisma.commsPlanEntry.findMany({
        where: { projectId },
        orderBy: { createdAt: "asc" },
      });
    case "weekly-status":
      return prisma.weeklyStatusStub.findMany({
        where: { projectId },
        orderBy: { createdAt: "desc" },
      });
    case "risks":
      return prisma.riskRegisterEntry.findMany({
        where: { projectId },
        orderBy: { createdAt: "desc" },
        include: { _count: { select: { issueLogs: true } } },
      });
    case "issue-logs":
      return prisma.issueLogEntry.findMany({
        where: { projectId },
        orderBy: { createdAt: "desc" },
        include: { risk: { select: { id: true, title: true } } },
      });
    case "vendors":
      return prisma.projectVendor.findMany({
        where: { projectId },
        orderBy: { name: "asc" },
      });
    case "documents":
      return prisma.projectDocument.findMany({
        where: { projectId },
        orderBy: { createdAt: "desc" },
      });
  }
}

export async function createRegister(
  kind: RegisterKind,
  projectId: string,
  data: Record<string, unknown>,
) {
  switch (kind) {
    case "change-requests": {
      const last = await prisma.changeRequest.findFirst({
        where: { projectId },
        orderBy: { number: "desc" },
        select: { number: true },
      });
      const d = data as z.infer<typeof changeRequestBodySchema>;
      return prisma.changeRequest.create({
        data: {
          projectId,
          number: (last?.number ?? 0) + 1,
          title: d.title,
          description: emptyToNull(d.description),
          rationale: emptyToNull(d.rationale),
          impactScope: emptyToNull(d.impactScope),
          impactSchedule: emptyToNull(d.impactSchedule),
          impactCost: emptyToNull(d.impactCost),
          status: d.status,
        },
      });
    }
    case "decisions": {
      const d = data as z.infer<typeof decisionBodySchema>;
      return prisma.decisionLogEntry.create({
        data: {
          projectId,
          title: d.title,
          decision: d.decision,
          context: emptyToNull(d.context),
          decidedBy: emptyToNull(d.decidedBy),
          decidedAt: parseOptionalDate(d.decidedAt) ?? new Date(),
        },
      });
    }
    case "escalations": {
      const d = data as z.infer<typeof escalationBodySchema>;
      return prisma.escalationMatrixEntry.create({
        data: {
          projectId,
          level: d.level,
          trigger: d.trigger,
          ownerRole: emptyToNull(d.ownerRole),
          contactName: emptyToNull(d.contactName),
          contactEmail: emptyToNull(d.contactEmail),
          notes: emptyToNull(d.notes),
        },
      });
    }
    case "requirements": {
      const d = data as z.infer<typeof requirementBodySchema>;
      return prisma.requirement.create({
        data: {
          projectId,
          title: d.title,
          code: emptyToNull(d.code),
          description: emptyToNull(d.description),
          priority: d.priority,
          status: d.status,
          source: emptyToNull(d.source),
          wbsItemId: emptyToNull(d.wbsItemId),
        },
        include: { wbsItem: { select: { id: true, code: true, name: true } } },
      });
    }
    case "acceptance": {
      const d = data as z.infer<typeof acceptanceBodySchema>;
      return prisma.acceptanceSignoff.create({
        data: {
          projectId,
          title: d.title,
          deliverable: emptyToNull(d.deliverable),
          criteria: emptyToNull(d.criteria),
          signedBy: emptyToNull(d.signedBy),
          signedAt: parseOptionalDate(d.signedAt) ?? null,
          status: d.status,
          notes: emptyToNull(d.notes),
        },
      });
    }
    case "milestones": {
      const d = data as z.infer<typeof milestoneBodySchema>;
      return prisma.milestone.create({
        data: {
          projectId,
          name: d.name,
          description: emptyToNull(d.description),
          targetDate: parseOptionalDate(d.targetDate) ?? null,
          status: d.status,
        },
      });
    }
    case "budget-lines": {
      const d = data as z.infer<typeof budgetLineBodySchema>;
      return prisma.budgetLine.create({
        data: {
          projectId,
          name: d.name,
          amount: d.amount,
          currency: d.currency,
          category: emptyToNull(d.category),
          notes: emptyToNull(d.notes),
          wbsItemId: emptyToNull(d.wbsItemId),
        },
        include: { wbsItem: { select: { id: true, code: true, name: true } } },
      });
    }
    case "expenses": {
      const d = data as z.infer<typeof expenseBodySchema>;
      return prisma.expenseEntry.create({
        data: {
          projectId,
          title: d.title,
          amount: d.amount,
          currency: d.currency,
          spentOn: parseOptionalDate(d.spentOn) ?? null,
          category: emptyToNull(d.category),
          notes: emptyToNull(d.notes),
        },
      });
    }
    case "invoices": {
      const d = data as z.infer<typeof invoiceBodySchema>;
      return prisma.invoiceLogEntry.create({
        data: {
          projectId,
          vendorName: emptyToNull(d.vendorName),
          invoiceNo: emptyToNull(d.invoiceNo),
          amount: d.amount,
          currency: d.currency,
          status: d.status,
          dueDate: parseOptionalDate(d.dueDate) ?? null,
          notes: emptyToNull(d.notes),
        },
      });
    }
    case "qa-tests": {
      const d = data as z.infer<typeof qaTestBodySchema>;
      return prisma.qaTestLog.create({
        data: {
          projectId,
          title: d.title,
          result: d.result,
          executedAt: parseOptionalDate(d.executedAt) ?? null,
          notes: emptyToNull(d.notes),
        },
      });
    }
    case "audits": {
      const d = data as z.infer<typeof auditBodySchema>;
      return prisma.auditStub.create({
        data: {
          projectId,
          title: d.title,
          findings: emptyToNull(d.findings),
          auditedAt: parseOptionalDate(d.auditedAt) ?? null,
          status: d.status,
        },
      });
    }
    case "raci": {
      const d = data as z.infer<typeof raciBodySchema>;
      return prisma.raciEntry.create({
        data: {
          projectId,
          activity: d.activity,
          roleOrPerson: d.roleOrPerson,
          raci: d.raci,
          notes: emptyToNull(d.notes),
        },
      });
    }
    case "capacity": {
      const d = data as z.infer<typeof capacityBodySchema>;
      return prisma.capacityStub.create({
        data: {
          projectId,
          personName: d.personName,
          weekLabel: emptyToNull(d.weekLabel),
          availableHrs: d.availableHrs,
          allocatedHrs: d.allocatedHrs,
          notes: emptyToNull(d.notes),
        },
      });
    }
    case "onboarding": {
      const d = data as z.infer<typeof onboardingBodySchema>;
      return prisma.onboardingChecklistItem.create({
        data: {
          projectId,
          text: d.text,
          done: d.done,
          sortOrder: d.sortOrder,
        },
      });
    }
    case "comms-plan": {
      const d = data as z.infer<typeof commsPlanBodySchema>;
      return prisma.commsPlanEntry.create({
        data: {
          projectId,
          audience: d.audience,
          message: emptyToNull(d.message),
          channel: emptyToNull(d.channel),
          frequency: emptyToNull(d.frequency),
          owner: emptyToNull(d.owner),
          notes: emptyToNull(d.notes),
        },
      });
    }
    case "weekly-status": {
      const d = data as z.infer<typeof weeklyStatusBodySchema>;
      return prisma.weeklyStatusStub.create({
        data: {
          projectId,
          weekLabel: d.weekLabel,
          summary: emptyToNull(d.summary),
          accomplishments: emptyToNull(d.accomplishments),
          plans: emptyToNull(d.plans),
          blockers: emptyToNull(d.blockers),
        },
      });
    }
    case "risks": {
      const d = data as z.infer<typeof riskBodySchema>;
      return prisma.riskRegisterEntry.create({
        data: {
          projectId,
          title: d.title,
          description: emptyToNull(d.description),
          probability: d.probability,
          impact: d.impact,
          mitigation: emptyToNull(d.mitigation),
          owner: emptyToNull(d.owner),
          status: d.status,
          dueDate: parseOptionalDate(d.dueDate) ?? null,
        },
      });
    }
    case "issue-logs": {
      const d = data as z.infer<typeof issueLogBodySchema>;
      return prisma.issueLogEntry.create({
        data: {
          projectId,
          title: d.title,
          description: emptyToNull(d.description),
          status: d.status,
          severity: d.severity,
          owner: emptyToNull(d.owner),
          riskId: emptyToNull(d.riskId),
          wbsItemId: emptyToNull(d.wbsItemId),
          milestoneId: emptyToNull(d.milestoneId),
          dueDate: parseOptionalDate(d.dueDate) ?? null,
        },
        include: { risk: { select: { id: true, title: true } } },
      });
    }
    case "vendors": {
      const d = data as z.infer<typeof vendorBodySchema>;
      return prisma.projectVendor.create({
        data: {
          projectId,
          name: d.name,
          contact: emptyToNull(d.contact),
          email: emptyToNull(d.email),
          phone: emptyToNull(d.phone),
          notes: emptyToNull(d.notes),
        },
      });
    }
    case "documents": {
      const d = data as z.infer<typeof documentBodySchema>;
      return prisma.projectDocument.create({
        data: {
          projectId,
          title: d.title,
          category: emptyToNull(d.category),
          url: emptyToNull(d.url),
          checklist: d.checklist,
          notes: emptyToNull(d.notes),
        },
      });
    }
  }
}

export async function deleteRegister(
  kind: RegisterKind,
  projectId: string,
  id: string,
): Promise<boolean> {
  const where = { id, projectId };
  let count = 0;
  switch (kind) {
    case "change-requests":
      count = (await prisma.changeRequest.deleteMany({ where })).count;
      break;
    case "decisions":
      count = (await prisma.decisionLogEntry.deleteMany({ where })).count;
      break;
    case "escalations":
      count = (await prisma.escalationMatrixEntry.deleteMany({ where })).count;
      break;
    case "requirements":
      count = (await prisma.requirement.deleteMany({ where })).count;
      break;
    case "acceptance":
      count = (await prisma.acceptanceSignoff.deleteMany({ where })).count;
      break;
    case "milestones":
      count = (await prisma.milestone.deleteMany({ where })).count;
      break;
    case "budget-lines":
      count = (await prisma.budgetLine.deleteMany({ where })).count;
      break;
    case "expenses":
      count = (await prisma.expenseEntry.deleteMany({ where })).count;
      break;
    case "invoices":
      count = (await prisma.invoiceLogEntry.deleteMany({ where })).count;
      break;
    case "qa-tests":
      count = (await prisma.qaTestLog.deleteMany({ where })).count;
      break;
    case "audits":
      count = (await prisma.auditStub.deleteMany({ where })).count;
      break;
    case "raci":
      count = (await prisma.raciEntry.deleteMany({ where })).count;
      break;
    case "capacity":
      count = (await prisma.capacityStub.deleteMany({ where })).count;
      break;
    case "onboarding":
      count = (await prisma.onboardingChecklistItem.deleteMany({ where })).count;
      break;
    case "comms-plan":
      count = (await prisma.commsPlanEntry.deleteMany({ where })).count;
      break;
    case "weekly-status":
      count = (await prisma.weeklyStatusStub.deleteMany({ where })).count;
      break;
    case "risks":
      count = (await prisma.riskRegisterEntry.deleteMany({ where })).count;
      break;
    case "issue-logs":
      count = (await prisma.issueLogEntry.deleteMany({ where })).count;
      break;
    case "vendors":
      count = (await prisma.projectVendor.deleteMany({ where })).count;
      break;
    case "documents":
      count = (await prisma.projectDocument.deleteMany({ where })).count;
      break;
  }
  return count > 0;
}
