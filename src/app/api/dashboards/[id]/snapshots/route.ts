import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError } from "@/lib/project-api";
import { snapshotCreateSchema } from "@/lib/dashboards/schemas";
import { computeAllMetrics } from "@/lib/dashboards/metrics";
import type { Prisma } from "@/generated/prisma/client";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const dashboard = await prisma.dashboard.findUnique({ where: { id }, select: { id: true } });
    if (!dashboard) return jsonError("Dashboard not found", 404);
    const snapshots = await prisma.dashboardSnapshot.findMany({
      where: { dashboardId: id },
      orderBy: { capturedAt: "desc" },
      take: 50,
    });
    return NextResponse.json({ snapshots });
  } catch (error) {
    console.error("list snapshots failed", error);
    return jsonError("Failed to list snapshots", 500);
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const dashboard = await prisma.dashboard.findUnique({
      where: { id },
      select: { id: true, projectId: true, portfolioId: true },
    });
    if (!dashboard) return jsonError("Dashboard not found", 404);

    const parsed = snapshotCreateSchema.safeParse(await request.json().catch(() => ({})));
    if (!parsed.success) {
      return jsonError("Invalid snapshot payload", 400, parsed.error.flatten());
    }

    const metrics = await computeAllMetrics({
      projectIds: dashboard.projectId ? [dashboard.projectId] : [],
      portfolioId: dashboard.portfolioId,
    });

    const snapshot = await prisma.dashboardSnapshot.create({
      data: {
        dashboardId: id,
        label: parsed.data.label ?? null,
        payload: metrics as unknown as Prisma.InputJsonValue,
      },
    });

    return NextResponse.json(snapshot, { status: 201 });
  } catch (error) {
    console.error("create snapshot failed", error);
    return jsonError("Failed to create snapshot", 500);
  }
}
