import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError } from "@/lib/project-api";
import { widgetCreateSchema } from "@/lib/dashboards/schemas";
import { defaultWidgetPlacement } from "@/lib/dashboards/service";
import type { Prisma } from "@/generated/prisma/client";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const dashboard = await prisma.dashboard.findUnique({ where: { id }, select: { id: true } });
    if (!dashboard) return jsonError("Dashboard not found", 404);
    const widgets = await prisma.dashboardWidget.findMany({
      where: { dashboardId: id },
      orderBy: [{ sortOrder: "asc" }, { y: "asc" }, { x: "asc" }],
    });
    return NextResponse.json({ widgets });
  } catch (error) {
    console.error("list widgets failed", error);
    return jsonError("Failed to list widgets", 500);
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const dashboard = await prisma.dashboard.findUnique({ where: { id }, select: { id: true } });
    if (!dashboard) return jsonError("Dashboard not found", 404);

    const parsed = widgetCreateSchema.safeParse(await request.json());
    if (!parsed.success) {
      return jsonError("Invalid widget payload", 400, parsed.error.flatten());
    }

    const existing = await prisma.dashboardWidget.findMany({
      where: { dashboardId: id },
      select: { y: true, h: true },
    });
    const placement = defaultWidgetPlacement(parsed.data.widgetType, existing);

    const widget = await prisma.dashboardWidget.create({
      data: {
        dashboardId: id,
        widgetType: parsed.data.widgetType,
        title: parsed.data.title ?? placement.title,
        groupKey: parsed.data.groupKey ?? placement.groupKey,
        x: parsed.data.x ?? placement.x,
        y: parsed.data.y ?? placement.y,
        w: parsed.data.w ?? placement.w,
        h: parsed.data.h ?? placement.h,
        config: (parsed.data.config ?? undefined) as Prisma.InputJsonValue | undefined,
        narrative: parsed.data.narrative ?? null,
        sortOrder: parsed.data.sortOrder ?? existing.length,
      },
    });

    return NextResponse.json(widget, { status: 201 });
  } catch (error) {
    console.error("create widget failed", error);
    return jsonError("Failed to create widget", 500);
  }
}
