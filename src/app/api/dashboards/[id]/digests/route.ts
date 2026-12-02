import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError } from "@/lib/project-api";
import { digestCreateSchema } from "@/lib/dashboards/schemas";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const dashboard = await prisma.dashboard.findUnique({ where: { id }, select: { id: true } });
    if (!dashboard) return jsonError("Dashboard not found", 404);
    const digests = await prisma.dashboardDigest.findMany({
      where: { dashboardId: id },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ digests });
  } catch (error) {
    console.error("list digests failed", error);
    return jsonError("Failed to list digests", 500);
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const dashboard = await prisma.dashboard.findUnique({ where: { id }, select: { id: true } });
    if (!dashboard) return jsonError("Dashboard not found", 404);

    const parsed = digestCreateSchema.safeParse(await request.json());
    if (!parsed.success) {
      return jsonError("Invalid digest payload", 400, parsed.error.flatten());
    }

    const digest = await prisma.dashboardDigest.create({
      data: {
        dashboardId: id,
        cadence: parsed.data.cadence ?? "WEEKLY",
        channel: parsed.data.channel ?? "EMAIL",
        target: parsed.data.target ?? null,
        enabled: parsed.data.enabled ?? false,
        notes:
          parsed.data.notes ??
          "Stub only — wire email/PDF/CSV runners in a later phase.",
      },
    });

    return NextResponse.json(digest, { status: 201 });
  } catch (error) {
    console.error("create digest failed", error);
    return jsonError("Failed to create digest", 500);
  }
}
