import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError } from "@/lib/project-api";
import { widgetUpdateSchema } from "@/lib/dashboards/schemas";
import { Prisma } from "@/generated/prisma/client";

type RouteContext = { params: Promise<{ id: string; widgetId: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { id, widgetId } = await context.params;
    const existing = await prisma.dashboardWidget.findFirst({
      where: { id: widgetId, dashboardId: id },
      select: { id: true },
    });
    if (!existing) return jsonError("Widget not found", 404);

    const parsed = widgetUpdateSchema.safeParse(await request.json());
    if (!parsed.success) {
      return jsonError("Invalid widget update", 400, parsed.error.flatten());
    }

    const data: Prisma.DashboardWidgetUpdateInput = {};
    if (parsed.data.title !== undefined) data.title = parsed.data.title;
    if (parsed.data.groupKey !== undefined) data.groupKey = parsed.data.groupKey;
    if (parsed.data.x !== undefined) data.x = parsed.data.x;
    if (parsed.data.y !== undefined) data.y = parsed.data.y;
    if (parsed.data.w !== undefined) data.w = parsed.data.w;
    if (parsed.data.h !== undefined) data.h = parsed.data.h;
    if (parsed.data.narrative !== undefined) data.narrative = parsed.data.narrative;
    if (parsed.data.sortOrder !== undefined) data.sortOrder = parsed.data.sortOrder;
    if (parsed.data.widgetType !== undefined) data.widgetType = parsed.data.widgetType;
    if (parsed.data.config !== undefined) {
      data.config =
        parsed.data.config === null
          ? Prisma.DbNull
          : (parsed.data.config as Prisma.InputJsonValue);
    }

    const widget = await prisma.dashboardWidget.update({
      where: { id: widgetId },
      data,
    });

    return NextResponse.json(widget);
  } catch (error) {
    console.error("update widget failed", error);
    return jsonError("Failed to update widget", 500);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { id, widgetId } = await context.params;
    const existing = await prisma.dashboardWidget.findFirst({
      where: { id: widgetId, dashboardId: id },
      select: { id: true },
    });
    if (!existing) return jsonError("Widget not found", 404);
    await prisma.dashboardWidget.delete({ where: { id: widgetId } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("delete widget failed", error);
    return jsonError("Failed to delete widget", 500);
  }
}
