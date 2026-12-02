import { prisma } from "@/lib/prisma";
import { ROLE_TEMPLATE_SPECS, type TemplateWidgetSpec } from "@/lib/dashboards/templates";
import { WIDGET_CATALOG, type RoleTemplateValue, type WidgetTypeValue } from "@/lib/dashboards/types";
import type { Prisma } from "@/generated/prisma/client";

export const dashboardInclude = {
  widgets: { orderBy: [{ sortOrder: "asc" as const }, { y: "asc" as const }, { x: "asc" as const }] },
  digests: { orderBy: { createdAt: "desc" as const } },
  snapshots: { orderBy: { capturedAt: "desc" as const }, take: 10 },
  project: { select: { id: true, key: true, name: true } },
  portfolio: { select: { id: true, name: true } },
  _count: { select: { widgets: true, snapshots: true } },
} satisfies Prisma.DashboardInclude;

function widgetCreateData(dashboardId: string, spec: TemplateWidgetSpec, index: number) {
  const meta = WIDGET_CATALOG[spec.widgetType];
  return {
    dashboardId,
    widgetType: spec.widgetType,
    title: spec.title ?? meta.label,
    groupKey: spec.groupKey ?? meta.group,
    x: spec.x,
    y: spec.y,
    w: spec.w ?? meta.defaultW,
    h: spec.h ?? meta.defaultH,
    config: (spec.config ?? undefined) as Prisma.InputJsonValue | undefined,
    narrative: spec.narrative ?? null,
    sortOrder: index,
  };
}

/** Ensure the three role templates exist (idempotent). */
export async function ensureRoleTemplates() {
  const created: string[] = [];
  for (const spec of ROLE_TEMPLATE_SPECS) {
    const existing = await prisma.dashboard.findFirst({
      where: { isTemplate: true, roleTemplate: spec.roleTemplate, projectId: null, portfolioId: null },
      select: { id: true },
    });
    if (existing) continue;

    const dashboard = await prisma.dashboard.create({
      data: {
        name: spec.name,
        description: spec.description,
        scope: "GLOBAL",
        roleTemplate: spec.roleTemplate,
        isTemplate: true,
        widgets: {
          create: spec.widgets.map((widget, index) => {
            const meta = WIDGET_CATALOG[widget.widgetType];
            return {
              widgetType: widget.widgetType,
              title: widget.title ?? meta.label,
              groupKey: widget.groupKey ?? meta.group,
              x: widget.x,
              y: widget.y,
              w: widget.w ?? meta.defaultW,
              h: widget.h ?? meta.defaultH,
              config: (widget.config ?? undefined) as Prisma.InputJsonValue | undefined,
              narrative: widget.narrative ?? null,
              sortOrder: index,
            };
          }),
        },
      },
    });
    created.push(dashboard.id);
  }
  return created;
}

export async function cloneWidgetsFromTemplate(
  dashboardId: string,
  role: Exclude<RoleTemplateValue, "CUSTOM">,
) {
  const spec = ROLE_TEMPLATE_SPECS.find((t) => t.roleTemplate === role);
  if (!spec) return 0;
  await prisma.dashboardWidget.createMany({
    data: spec.widgets.map((widget, index) => widgetCreateData(dashboardId, widget, index)),
  });
  return spec.widgets.length;
}

export async function cloneWidgetsFromDashboard(targetId: string, sourceId: string) {
  const source = await prisma.dashboard.findUnique({
    where: { id: sourceId },
    include: { widgets: true },
  });
  if (!source) return 0;
  await prisma.dashboardWidget.createMany({
    data: source.widgets.map((widget, index) => ({
      dashboardId: targetId,
      widgetType: widget.widgetType,
      title: widget.title,
      groupKey: widget.groupKey,
      x: widget.x,
      y: widget.y,
      w: widget.w,
      h: widget.h,
      config: widget.config === null ? undefined : (widget.config as Prisma.InputJsonValue),
      narrative: widget.narrative,
      sortOrder: widget.sortOrder ?? index,
    })),
  });
  return source.widgets.length;
}

export function defaultWidgetPlacement(
  type: WidgetTypeValue,
  existing: { y: number; h: number }[],
) {
  const meta = WIDGET_CATALOG[type];
  const maxBottom = existing.reduce((max, w) => Math.max(max, w.y + w.h - 1), 0);
  return {
    title: meta.label,
    groupKey: meta.group,
    x: 1,
    y: maxBottom + 1,
    w: meta.defaultW,
    h: meta.defaultH,
  };
}
