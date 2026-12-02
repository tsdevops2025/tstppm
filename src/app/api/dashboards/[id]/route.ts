import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError } from "@/lib/project-api";
import { dashboardUpdateSchema } from "@/lib/dashboards/schemas";
import { dashboardInclude } from "@/lib/dashboards/service";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const dashboard = await prisma.dashboard.findUnique({
      where: { id },
      include: dashboardInclude,
    });
    if (!dashboard) return jsonError("Dashboard not found", 404);
    return NextResponse.json(dashboard);
  } catch (error) {
    console.error("get dashboard failed", error);
    return jsonError("Failed to load dashboard", 500);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const existing = await prisma.dashboard.findUnique({ where: { id }, select: { id: true } });
    if (!existing) return jsonError("Dashboard not found", 404);

    const parsed = dashboardUpdateSchema.safeParse(await request.json());
    if (!parsed.success) {
      return jsonError("Invalid dashboard update", 400, parsed.error.flatten());
    }

    const dashboard = await prisma.dashboard.update({
      where: { id },
      data: {
        ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
        ...(parsed.data.description !== undefined ? { description: parsed.data.description } : {}),
        ...(parsed.data.roleTemplate !== undefined ? { roleTemplate: parsed.data.roleTemplate } : {}),
        ...(parsed.data.layoutCols !== undefined ? { layoutCols: parsed.data.layoutCols } : {}),
        ...(parsed.data.projectId !== undefined ? { projectId: parsed.data.projectId } : {}),
        ...(parsed.data.portfolioId !== undefined ? { portfolioId: parsed.data.portfolioId } : {}),
        ...(parsed.data.scope !== undefined ? { scope: parsed.data.scope } : {}),
      },
      include: dashboardInclude,
    });

    return NextResponse.json(dashboard);
  } catch (error) {
    console.error("update dashboard failed", error);
    return jsonError("Failed to update dashboard", 500);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const existing = await prisma.dashboard.findUnique({
      where: { id },
      select: { id: true, isTemplate: true },
    });
    if (!existing) return jsonError("Dashboard not found", 404);
    if (existing.isTemplate) {
      return jsonError("Seeded role templates cannot be deleted", 400);
    }
    await prisma.dashboard.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("delete dashboard failed", error);
    return jsonError("Failed to delete dashboard", 500);
  }
}
