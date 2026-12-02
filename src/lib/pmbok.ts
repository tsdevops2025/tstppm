import { z } from "zod";

/** Nine PMBOK-oriented project hub areas (v1). */
export const PMBOK_AREAS = [
  {
    slug: "governance",
    label: "Governance & Integration",
    short: "Governance",
    description: "Charter, change requests, decision log, escalation matrix.",
  },
  {
    slug: "scope",
    label: "Scope & Deliverables",
    short: "Scope",
    description: "WBS (noun deliverables), dictionary, requirements, acceptance sign-off, baselines.",
  },
  {
    slug: "schedule",
    label: "Schedule & Milestones",
    short: "Schedule",
    description: "Milestones, WBS schedule bars, Gantt and calendar lenses.",
  },
  {
    slug: "cost",
    label: "Cost & Budget",
    short: "Cost",
    description: "Budget baseline lines, expense/burn stubs, invoice log.",
  },
  {
    slug: "quality",
    label: "Quality",
    short: "Quality",
    description: "Definition of Done checklists, QA/test logs, audit stubs.",
  },
  {
    slug: "resources",
    label: "Resources & Team",
    short: "Resources",
    description: "Teams from stakeholders, skills, RACI, capacity, onboarding.",
  },
  {
    slug: "communications",
    label: "Communications & Stakeholders",
    short: "Comms",
    description: "Stakeholder register, communications plan, weekly status stubs.",
  },
  {
    slug: "risks",
    label: "Risk & Issues",
    short: "Risks",
    description: "Risk register and issue/blocker log with promotion links.",
  },
  {
    slug: "procurement",
    label: "Procurement & Vendors",
    short: "Procurement",
    description: "Vendors, SOWs, PO/delivery tracker stubs.",
  },
] as const;

export type PmbokAreaSlug = (typeof PMBOK_AREAS)[number]["slug"];

export function pmbokAreaPath(projectId: string, slug: PmbokAreaSlug): string {
  return `/projects/${projectId}/${slug}`;
}

export const CHANGE_REQUEST_STATUSES = [
  "DRAFT",
  "SUBMITTED",
  "APPROVED",
  "REJECTED",
  "IMPLEMENTED",
] as const;

export const BASELINE_KINDS = ["SCOPE", "SCHEDULE", "COST"] as const;
export const RACI_TYPES = ["R", "A", "C", "I"] as const;
export const PROB_IMPACTS = ["LOW", "MEDIUM", "HIGH"] as const;
export const RISK_STATUSES = ["OPEN", "MITIGATING", "CLOSED", "ACCEPTED"] as const;
export const ISSUE_LOG_STATUSES = [
  "OPEN",
  "IN_PROGRESS",
  "BLOCKED",
  "RESOLVED",
  "CLOSED",
] as const;

const idSchema = z.string().trim().min(1).max(64);
const optionalId = z.union([z.literal(""), idSchema]).optional().nullable();
const optionalText = (max: number) =>
  z.string().trim().max(max).optional().nullable();

export const skillBodySchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: optionalText(500),
});

export const stakeholderSkillBodySchema = z.object({
  skillId: idSchema,
  level: optionalText(60),
  notes: optionalText(500),
});

export const projectSkillBodySchema = z.object({
  skillId: idSchema,
  required: z.boolean().optional().default(true),
  notes: optionalText(500),
});

export const teamBodySchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: optionalText(2000),
});

export const teamMemberBodySchema = z.object({
  stakeholderId: idSchema,
  roleTitle: optionalText(120),
  allocationPct: z.number().int().min(0).max(100).optional().default(100),
  notes: optionalText(1000),
});

export const charterBodySchema = z.object({
  purpose: optionalText(4000),
  objectives: optionalText(4000),
  successCriteria: optionalText(4000),
  highLevelScope: optionalText(4000),
  assumptions: optionalText(4000),
  constraints: optionalText(4000),
  sponsorName: optionalText(200),
  approvedAt: z.string().datetime().optional().nullable(),
});

export const changeRequestBodySchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: optionalText(4000),
  rationale: optionalText(4000),
  impactScope: optionalText(2000),
  impactSchedule: optionalText(2000),
  impactCost: optionalText(2000),
  status: z.enum(CHANGE_REQUEST_STATUSES).optional().default("DRAFT"),
});

export const decisionBodySchema = z.object({
  title: z.string().trim().min(1).max(200),
  decision: z.string().trim().min(1).max(4000),
  context: optionalText(4000),
  decidedBy: optionalText(200),
  decidedAt: z.string().datetime().optional().nullable(),
});

export const escalationBodySchema = z.object({
  level: z.number().int().min(1).max(10).optional().default(1),
  trigger: z.string().trim().min(1).max(500),
  ownerRole: optionalText(120),
  contactName: optionalText(200),
  contactEmail: optionalText(320),
  notes: optionalText(2000),
});

export const DEP_TYPES = ["FS", "SS", "FF", "SF"] as const;
export const SCHEDULE_MODES = ["AUTO", "MANUAL"] as const;

export const wbsCreateSchema = z.object({
  name: z.string().trim().min(1).max(200),
  description: optionalText(4000),
  parentId: optionalId,
  dictionaryDef: optionalText(4000),
  acceptanceCriteria: optionalText(4000),
  responsibleRole: optionalText(200),
  /** Required when scope baseline is locked */
  changeRequestId: optionalId,
  milestoneId: optionalId,
  startDate: z.string().datetime().optional().nullable(),
  endDate: z.string().datetime().optional().nullable(),
  durationDays: z.number().int().min(0).max(3650).optional().nullable(),
  scheduleMode: z.enum(SCHEDULE_MODES).optional().default("MANUAL"),
  percentComplete: z.number().int().min(0).max(100).optional().default(0),
  assigneeName: optionalText(200),
  teamId: optionalId,
});

export const wbsUpdateSchema = z.object({
  name: z.string().trim().min(1).max(200).optional(),
  description: optionalText(4000),
  dictionaryDef: optionalText(4000),
  acceptanceCriteria: optionalText(4000),
  responsibleRole: optionalText(200),
  milestoneId: optionalId,
  sortOrder: z.number().int().min(0).max(9999).optional(),
  startDate: z.string().datetime().optional().nullable(),
  endDate: z.string().datetime().optional().nullable(),
  durationDays: z.number().int().min(0).max(3650).optional().nullable(),
  scheduleMode: z.enum(SCHEDULE_MODES).optional(),
  percentComplete: z.number().int().min(0).max(100).optional(),
  assigneeName: optionalText(200),
  teamId: optionalId,
});

export const wbsDepBodySchema = z.object({
  dependsOnId: idSchema,
  type: z.enum(DEP_TYPES).optional().default("FS"),
  lagDays: z.number().int().min(-3650).max(3650).optional().default(0),
});

export const scheduleMoveSchema = z.object({
  /** Event key like wbs:id or milestone:id */
  key: z.string().trim().min(3).max(120),
  start: z.string().datetime().nullable(),
  end: z.string().datetime().nullable().optional(),
  scheduleMode: z.enum(SCHEDULE_MODES).optional(),
  percentComplete: z.number().int().min(0).max(100).optional(),
  assigneeName: optionalText(200),
  teamId: optionalId,
  title: z.string().trim().min(1).max(200).optional(),
  dictionaryDef: optionalText(4000),
  acceptanceCriteria: optionalText(4000),
  responsibleRole: optionalText(200),
  description: optionalText(4000),
  status: optionalText(40),
  /** When true, still apply dates even if dependency warnings exist */
  acknowledgeConflicts: z.boolean().optional().default(false),
});

export const meetingBodySchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: optionalText(4000),
  startAt: z.string().datetime(),
  endAt: z.string().datetime().optional().nullable(),
  location: optionalText(200),
  owner: optionalText(200),
});

export const savedViewBodySchema = z.object({
  name: z.string().trim().min(1).max(120),
  lens: z.enum(["gantt", "calendar", "both"]).optional().default("both"),
  filters: z.record(z.string(), z.unknown()),
  projectId: optionalId,
});

export const requirementBodySchema = z.object({
  title: z.string().trim().min(1).max(200),
  code: optionalText(40),
  description: optionalText(4000),
  priority: z.string().trim().max(40).optional().default("MEDIUM"),
  status: z.string().trim().max(40).optional().default("proposed"),
  source: optionalText(200),
  wbsItemId: optionalId,
});

export const acceptanceBodySchema = z.object({
  title: z.string().trim().min(1).max(200),
  deliverable: optionalText(500),
  criteria: optionalText(4000),
  signedBy: optionalText(200),
  signedAt: z.string().datetime().optional().nullable(),
  status: z.string().trim().max(40).optional().default("pending"),
  notes: optionalText(2000),
});

export const baselineBodySchema = z.object({
  kind: z.enum(BASELINE_KINDS),
  name: z.string().trim().min(1).max(200),
  notes: optionalText(2000),
  lock: z.boolean().optional().default(false),
});

export const milestoneBodySchema = z.object({
  name: z.string().trim().min(1).max(200),
  description: optionalText(2000),
  targetDate: z.string().datetime().optional().nullable(),
  status: z.string().trim().max(40).optional().default("planned"),
});

export const milestoneDepBodySchema = z.object({
  dependsOnId: idSchema,
  type: z.enum(DEP_TYPES).optional().default("FS"),
  lagDays: z.number().int().min(-3650).max(3650).optional().default(0),
});

export const budgetLineBodySchema = z.object({
  name: z.string().trim().min(1).max(200),
  amount: z.coerce.number().finite(),
  currency: z.string().trim().min(1).max(8).optional().default("USD"),
  category: optionalText(120),
  notes: optionalText(2000),
  wbsItemId: optionalId,
});

export const expenseBodySchema = z.object({
  title: z.string().trim().min(1).max(200),
  amount: z.coerce.number().finite(),
  currency: z.string().trim().min(1).max(8).optional().default("USD"),
  spentOn: z.string().datetime().optional().nullable(),
  category: optionalText(120),
  notes: optionalText(2000),
});

export const invoiceBodySchema = z.object({
  vendorName: optionalText(200),
  invoiceNo: optionalText(80),
  amount: z.coerce.number().finite(),
  currency: z.string().trim().min(1).max(8).optional().default("USD"),
  status: z.string().trim().max(40).optional().default("logged"),
  dueDate: z.string().datetime().optional().nullable(),
  notes: optionalText(2000),
});

export const dodChecklistBodySchema = z.object({
  name: z.string().trim().min(1).max(200),
  description: optionalText(2000),
  items: z
    .array(z.object({ text: z.string().trim().min(1).max(500) }))
    .optional()
    .default([]),
});

export const qaTestBodySchema = z.object({
  title: z.string().trim().min(1).max(200),
  result: z.string().trim().max(40).optional().default("pending"),
  executedAt: z.string().datetime().optional().nullable(),
  notes: optionalText(2000),
});

export const auditBodySchema = z.object({
  title: z.string().trim().min(1).max(200),
  findings: optionalText(4000),
  auditedAt: z.string().datetime().optional().nullable(),
  status: z.string().trim().max(40).optional().default("planned"),
});

export const raciBodySchema = z.object({
  activity: z.string().trim().min(1).max(200),
  roleOrPerson: z.string().trim().min(1).max(200),
  raci: z.enum(RACI_TYPES),
  notes: optionalText(1000),
});

export const capacityBodySchema = z.object({
  personName: z.string().trim().min(1).max(200),
  weekLabel: optionalText(80),
  availableHrs: z.coerce.number().finite().optional().default(40),
  allocatedHrs: z.coerce.number().finite().optional().default(0),
  notes: optionalText(1000),
});

export const onboardingBodySchema = z.object({
  text: z.string().trim().min(1).max(500),
  done: z.boolean().optional().default(false),
  sortOrder: z.number().int().min(0).max(9999).optional().default(0),
});

export const commsPlanBodySchema = z.object({
  audience: z.string().trim().min(1).max(200),
  message: optionalText(2000),
  channel: optionalText(120),
  frequency: optionalText(120),
  owner: optionalText(200),
  notes: optionalText(2000),
});

export const weeklyStatusBodySchema = z.object({
  weekLabel: z.string().trim().min(1).max(80),
  summary: optionalText(4000),
  accomplishments: optionalText(4000),
  plans: optionalText(4000),
  blockers: optionalText(4000),
});

export const riskBodySchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: optionalText(4000),
  probability: z.enum(PROB_IMPACTS).optional().default("MEDIUM"),
  impact: z.enum(PROB_IMPACTS).optional().default("MEDIUM"),
  mitigation: optionalText(4000),
  owner: optionalText(200),
  status: z.enum(RISK_STATUSES).optional().default("OPEN"),
  dueDate: z.string().datetime().optional().nullable(),
});

export const issueLogBodySchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: optionalText(4000),
  status: z.enum(ISSUE_LOG_STATUSES).optional().default("OPEN"),
  severity: z.enum(PROB_IMPACTS).optional().default("MEDIUM"),
  owner: optionalText(200),
  riskId: optionalId,
  wbsItemId: optionalId,
  milestoneId: optionalId,
  dueDate: z.string().datetime().optional().nullable(),
});

export const vendorBodySchema = z.object({
  name: z.string().trim().min(1).max(200),
  contact: optionalText(200),
  email: optionalText(320),
  phone: optionalText(60),
  notes: optionalText(2000),
});

export const sowBodySchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: optionalText(4000),
  vendorId: optionalId,
  status: z.string().trim().max(40).optional().default("draft"),
  startDate: z.string().datetime().optional().nullable(),
  endDate: z.string().datetime().optional().nullable(),
  value: z.coerce.number().finite().optional().nullable(),
  currency: z.string().trim().min(1).max(8).optional().default("USD"),
});

export const poBodySchema = z.object({
  poNumber: optionalText(80),
  description: optionalText(2000),
  vendorId: optionalId,
  amount: z.coerce.number().finite().optional().nullable(),
  currency: z.string().trim().min(1).max(8).optional().default("USD"),
  status: z.string().trim().max(40).optional().default("draft"),
  deliveredAt: z.string().datetime().optional().nullable(),
  notes: optionalText(2000),
});

export const documentBodySchema = z.object({
  title: z.string().trim().min(1).max(200),
  category: optionalText(120),
  url: optionalText(1000),
  checklist: z.boolean().optional().default(false),
  notes: optionalText(2000),
});

export const crossLinkBodySchema = z.object({
  fromType: z.string().trim().min(1).max(40),
  fromId: idSchema,
  toType: z.string().trim().min(1).max(40),
  toId: idSchema,
  note: optionalText(500),
});

export function emptyToNull(value: string | null | undefined): string | null {
  if (value == null) return null;
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

export function parseOptionalDate(
  value: string | null | undefined,
): Date | null | undefined {
  if (value === undefined) return undefined;
  if (value == null || value === "") return null;
  return new Date(value);
}
