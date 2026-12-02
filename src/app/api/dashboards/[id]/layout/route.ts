import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError } from "@/lib/project-api";
import { layoutUpdateSchema } from "@/lib/dashboards/schemas";
import { dashboardInclude } from "@/lib/dashboards/service";

type RouteContext = { params: Promise<{ id: string }> };

export async function PUT(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const dashboard = await prisma.dashboard.findUnique({ where: { id }, select: { id: true } });
    if (!dashboard) return jsonError("Dashboard not found", 404);

    const parsed = layoutUpdateSchema.safeParse(await request.json());
    if (!parsed.success) {
      return jsonError("Invalid layout payload", 400, parsed.error.flatten());
    }

    await prisma.$transaction(
      parsed.data.widgets.map((widget, index) =>
        prisma.dashboardWidget.updateMany({
          where: { id: widget.id, dashboardId: id },
          data: {
            x: widget.x,
            y: widget.y,
            w: widget.w,
            h: widget.h,
            sortOrder: widget.sortOrder ?? index,
          },
        }),
      ),
    );

    const full = await prisma.dashboard.findUnique({
      where: { id },
      include: dashboardInclude,
    });
    return NextResponse.json(full);
  } catch (error) {
    console.error("update layout failed", error);
    return jsonError("Failed to update layout", 500);
  }
}
