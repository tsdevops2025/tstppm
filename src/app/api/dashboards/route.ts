import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError } from "@/lib/project-api";
import { dashboardCreateSchema } from "@/lib/dashboards/schemas";
import {
  cloneWidgetsFromDashboard,
  cloneWidgetsFromTemplate,
  dashboardInclude,
  ensureRoleTemplates,
} from "@/lib/dashboards/service";

export async function GET(request: Request) {
  try {
    await ensureRoleTemplates();
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get("projectId");
    const portfolioId = searchParams.get("portfolioId");
    const templatesOnly = searchParams.get("templates") === "1";
    const scope = searchParams.get("scope");

    const dashboards = await prisma.dashboard.findMany({
      where: {
        ...(templatesOnly ? { isTemplate: true } : {}),
        ...(projectId ? { OR: [{ projectId }, { isTemplate: true, scope: "GLOBAL" }] } : {}),
        ...(portfolioId ? { portfolioId } : {}),
        ...(scope ? { scope: scope as "GLOBAL" | "PORTFOLIO" | "PROJECT" } : {}),
      },
      orderBy: [{ isTemplate: "desc" }, { updatedAt: "desc" }],
      include: dashboardInclude,
    });

    return NextResponse.json({ dashboards });
  } catch (error) {
    console.error("list dashboards failed", error);
    return jsonError("Failed to list dashboards", 500);
  }
}

export async function POST(request: Request) {
  try {
    await ensureRoleTemplates();
    const parsed = dashboardCreateSchema.safeParse(await request.json());
    if (!parsed.success) {
      return jsonError("Invalid dashboard payload", 400, parsed.error.flatten());
    }

    const data = parsed.data;
    if (data.projectId) {
      const project = await prisma.project.findUnique({ where: { id: data.projectId }, select: { id: true } });
      if (!project) return jsonError("Project not found", 404);
    }
    if (data.portfolioId) {
      const portfolio = await prisma.portfolio.findUnique({
        where: { id: data.portfolioId },
        select: { id: true },
      });
      if (!portfolio) return jsonError("Portfolio not found", 404);
    }

    const scope =
      data.scope ??
      (data.projectId ? "PROJECT" : data.portfolioId ? "PORTFOLIO" : data.isTemplate ? "GLOBAL" : "GLOBAL");

    const dashboard = await prisma.dashboard.create({
      data: {
        name: data.name,
        description: data.description ?? null,
        scope,
        projectId: data.projectId ?? null,
        portfolioId: data.portfolioId ?? null,
        roleTemplate: data.fromTemplate ?? data.roleTemplate ?? "CUSTOM",
        isTemplate: data.isTemplate ?? false,
        layoutCols: data.layoutCols ?? 12,
      },
    });

    if (data.fromTemplate) {
      await cloneWidgetsFromTemplate(dashboard.id, data.fromTemplate);
    } else if (data.fromDashboardId) {
      await cloneWidgetsFromDashboard(dashboard.id, data.fromDashboardId);
    }

    const full = await prisma.dashboard.findUnique({
      where: { id: dashboard.id },
      include: dashboardInclude,
    });

    return NextResponse.json(full, { status: 201 });
  } catch (error) {
    console.error("create dashboard failed", error);
    return jsonError("Failed to create dashboard", 500);
  }
}
