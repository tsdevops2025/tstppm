import type { RoleTemplateValue, WidgetTypeValue } from "@/lib/dashboards/types";
import { WIDGET_CATALOG } from "@/lib/dashboards/types";

export type TemplateWidgetSpec = {
  widgetType: WidgetTypeValue;
  title?: string;
  groupKey?: string;
  x: number;
  y: number;
  w?: number;
  h?: number;
  narrative?: string;
  config?: Record<string, unknown>;
};

export type RoleTemplateSpec = {
  roleTemplate: Exclude<RoleTemplateValue, "CUSTOM">;
  name: string;
  description: string;
  widgets: TemplateWidgetSpec[];
};

function w(type: WidgetTypeValue, overrides: Partial<TemplateWidgetSpec> & Pick<TemplateWidgetSpec, "x" | "y">): TemplateWidgetSpec {
  const meta = WIDGET_CATALOG[type];
  return {
    widgetType: type,
    title: overrides.title ?? meta.label,
    groupKey: overrides.groupKey ?? meta.group,
    x: overrides.x,
    y: overrides.y,
    w: overrides.w ?? meta.defaultW,
    h: overrides.h ?? meta.defaultH,
    narrative: overrides.narrative,
    config: overrides.config,
  };
}

/** Seeded role templates (isTemplate=true, no project binding). */
export const ROLE_TEMPLATE_SPECS: RoleTemplateSpec[] = [
  {
    roleTemplate: "EXEC",
    name: "Executive scorecard",
    description: "RAG health, cost, milestones, risks, and narrative for leadership digests.",
    widgets: [
      w("NARRATIVE", {
        x: 1,
        y: 1,
        w: 12,
        h: 2,
        narrative:
          "Executive summary — update this narrative before each digest. Focus on RAG shifts, major CRs, and ask decisions.",
      }),
      w("RAG_HEALTH", { x: 1, y: 3 }),
      w("BUDGET_ACTUALS", { x: 7, y: 3 }),
      w("MILESTONE_COUNTDOWN", { x: 1, y: 6 }),
      w("RISK_HEATMAP", { x: 5, y: 6 }),
      w("VENDOR_SPEND", { x: 10, y: 6, w: 3 }),
    ],
  },
  {
    roleTemplate: "PM",
    name: "PM delivery cockpit",
    description: "Delivery controls: WBS, burn, EVM, CRs, issues, and workload.",
    widgets: [
      w("RAG_HEALTH", { x: 1, y: 1 }),
      w("EVM", { x: 7, y: 1 }),
      w("CR_BASELINE_DRIFT", { x: 11, y: 1, w: 2, h: 3 }),
      w("WBS_COMPLETION", { x: 1, y: 4 }),
      w("BURN_CHART", { x: 7, y: 4 }),
      w("CFD", { x: 1, y: 8 }),
      w("ISSUE_AGING", { x: 7, y: 8 }),
      w("WORKLOAD_HEATMAP", { x: 1, y: 12 }),
      w("VELOCITY", { x: 7, y: 12 }),
    ],
  },
  {
    roleTemplate: "TEAM_LEAD",
    name: "Team lead board",
    description: "Team-facing: workload, issues, velocity, and near-term milestones.",
    widgets: [
      w("WORKLOAD_HEATMAP", { x: 1, y: 1 }),
      w("ISSUE_AGING", { x: 7, y: 1 }),
      w("VELOCITY", { x: 1, y: 5 }),
      w("MILESTONE_COUNTDOWN", { x: 5, y: 5 }),
      w("WBS_COMPLETION", { x: 9, y: 5, w: 4 }),
      w("NARRATIVE", {
        x: 1,
        y: 9,
        w: 12,
        h: 2,
        narrative: "Team notes — blockers, focus for the week, and help needed from the PM.",
      }),
    ],
  },
];
