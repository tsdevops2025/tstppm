/** Shared dashboard / widget constants for APIs and UI. */

export const DASHBOARD_SCOPES = ["GLOBAL", "PORTFOLIO", "PROJECT"] as const;
export type DashboardScopeValue = (typeof DASHBOARD_SCOPES)[number];

export const ROLE_TEMPLATES = ["EXEC", "PM", "TEAM_LEAD", "CUSTOM"] as const;
export type RoleTemplateValue = (typeof ROLE_TEMPLATES)[number];

export const WIDGET_TYPES = [
  "RAG_HEALTH",
  "CR_BASELINE_DRIFT",
  "WBS_COMPLETION",
  "BURN_CHART",
  "CFD",
  "EVM",
  "MILESTONE_COUNTDOWN",
  "BUDGET_ACTUALS",
  "VENDOR_SPEND",
  "RISK_HEATMAP",
  "ISSUE_AGING",
  "WORKLOAD_HEATMAP",
  "NARRATIVE",
  "VELOCITY",
] as const;
export type WidgetTypeValue = (typeof WIDGET_TYPES)[number];

export const DIGEST_CADENCES = ["DAILY", "WEEKLY", "MONTHLY"] as const;
export const DIGEST_CHANNELS = ["EMAIL", "PDF", "CSV"] as const;

export const WIDGET_CATALOG: Record<
  WidgetTypeValue,
  {
    label: string;
    description: string;
    /** PMBOK / thematic group for the widget picker */
    group: string;
    defaultW: number;
    defaultH: number;
  }
> = {
  RAG_HEALTH: {
    label: "RAG health scorecard",
    description: "Scope / schedule / cost / quality / risk thresholds.",
    group: "Integration",
    defaultW: 6,
    defaultH: 3,
  },
  CR_BASELINE_DRIFT: {
    label: "CR & baseline drift",
    description: "Open change requests and locked-baseline drift signals.",
    group: "Integration",
    defaultW: 4,
    defaultH: 3,
  },
  WBS_COMPLETION: {
    label: "WBS completion roll-up",
    description: "Percent complete by WBS code / parent.",
    group: "Scope",
    defaultW: 6,
    defaultH: 4,
  },
  BURN_CHART: {
    label: "Burn-up / burndown",
    description: "Issue completion vs remaining over time.",
    group: "Schedule",
    defaultW: 6,
    defaultH: 4,
  },
  CFD: {
    label: "Cumulative flow",
    description: "Issue status bands over recent weeks.",
    group: "Schedule",
    defaultW: 6,
    defaultH: 4,
  },
  EVM: {
    label: "EVM (SPI / SV / slippage)",
    description: "Schedule performance from WBS progress vs plan.",
    group: "Schedule",
    defaultW: 4,
    defaultH: 3,
  },
  MILESTONE_COUNTDOWN: {
    label: "Milestone countdown",
    description: "Upcoming / slipped milestones.",
    group: "Schedule",
    defaultW: 4,
    defaultH: 4,
  },
  BUDGET_ACTUALS: {
    label: "Budget vs actuals",
    description: "Burn, EAC/ETC, CPI from budget and expenses.",
    group: "Cost",
    defaultW: 6,
    defaultH: 3,
  },
  VENDOR_SPEND: {
    label: "Vendor spend",
    description: "SOW / PO / invoice totals by vendor.",
    group: "Procurement",
    defaultW: 4,
    defaultH: 4,
  },
  RISK_HEATMAP: {
    label: "5×5 risk heatmap",
    description: "Probability × impact grid (LOW/MED/HIGH mapped to 1/3/5).",
    group: "Risk",
    defaultW: 5,
    defaultH: 4,
  },
  ISSUE_AGING: {
    label: "Issue aging / MTTR",
    description: "Open age, MTTR, blocked WBS links.",
    group: "Risk",
    defaultW: 5,
    defaultH: 4,
  },
  WORKLOAD_HEATMAP: {
    label: "Workload utilization",
    description: "Capacity stubs and team allocation %.",
    group: "Resources",
    defaultW: 6,
    defaultH: 4,
  },
  NARRATIVE: {
    label: "Narrative block",
    description: "Free-text commentary for exec digests.",
    group: "Narrative",
    defaultW: 12,
    defaultH: 2,
  },
  VELOCITY: {
    label: "Velocity",
    description: "Issues completed per recent week.",
    group: "Schedule",
    defaultW: 4,
    defaultH: 3,
  },
};

export const ROLE_TEMPLATE_LABELS: Record<RoleTemplateValue, string> = {
  EXEC: "Executive",
  PM: "Project manager",
  TEAM_LEAD: "Team lead",
  CUSTOM: "Custom",
};
