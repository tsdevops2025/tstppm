import { NextResponse } from "next/server";
import { jsonError, requireProject } from "@/lib/project-api";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ projectId: string; id: string }> };

export async function POST(_request: Request, context: RouteContext) {
  try {
    const { projectId, id } = await context.params;
    const project = await requireProject(projectId);
    if (!project) return jsonError("Project not found", 404);

    const baseline = await prisma.projectBaseline.findFirst({
      where: { id, projectId },
    });
    if (!baseline) return jsonError("Baseline not found", 404);
    if (baseline.locked) return jsonError("Baseline already locked", 409);

    const updated = await prisma.projectBaseline.update({
      where: { id },
      data: { locked: true, lockedAt: new Date() },
    });
    return NextResponse.json(updated);
  } catch (error) {
    console.error("lock baseline failed", error);
    return jsonError("Failed to lock baseline", 500);
  }
}
