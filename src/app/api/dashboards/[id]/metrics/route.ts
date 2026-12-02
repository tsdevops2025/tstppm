import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError } from "@/lib/project-api";
import { computeAllMetrics } from "@/lib/dashboards/metrics";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const dashboard = await prisma.dashboard.findUnique({
      where: { id },
      select: { id: true, projectId: true, portfolioId: true, scope: true },
    });
    if (!dashboard) return jsonError("Dashboard not found", 404);

    const { searchParams } = new URL(request.url);
    const overrideProjectId = searchParams.get("projectId");
    const overridePortfolioId = searchParams.get("portfolioId");

    const projectIds: string[] = [];
    if (overrideProjectId) projectIds.push(overrideProjectId);
    else if (dashboard.projectId) projectIds.push(dashboard.projectId);

    const metrics = await computeAllMetrics({
      projectIds,
      portfolioId: overridePortfolioId ?? dashboard.portfolioId,
    });

    return NextResponse.json({ dashboardId: id, metrics });
  } catch (error) {
    console.error("dashboard metrics failed", error);
    return jsonError("Failed to compute metrics", 500);
  }
}
