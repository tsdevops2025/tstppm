import { NextResponse } from "next/server";
import { milestoneDepBodySchema } from "@/lib/pmbok";
import { jsonError, requireProject } from "@/lib/project-api";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ projectId: string; id: string }> };

export async function POST(request: Request, context: RouteContext) {
  try {
    const { projectId, id } = await context.params;
    const project = await requireProject(projectId);
    if (!project) return jsonError("Project not found", 404);

    const milestone = await prisma.milestone.findFirst({
      where: { id, projectId },
    });
    if (!milestone) return jsonError("Milestone not found", 404);

    const parsed = milestoneDepBodySchema.safeParse(await request.json());
    if (!parsed.success) {
      return jsonError("Invalid dependency payload", 400, parsed.error.flatten());
    }

    if (parsed.data.dependsOnId === id) {
      return jsonError("Milestone cannot depend on itself", 400);
    }

    const dependsOn = await prisma.milestone.findFirst({
      where: { id: parsed.data.dependsOnId, projectId },
    });
    if (!dependsOn) return jsonError("Prerequisite milestone not found", 400);

    const dep = await prisma.milestoneDependency.create({
      data: {
        milestoneId: id,
        dependsOnId: parsed.data.dependsOnId,
        type: parsed.data.type,
      },
    });
    return NextResponse.json(dep, { status: 201 });
  } catch (error) {
    console.error("create milestone dependency failed", error);
    return jsonError("Failed to create milestone dependency", 500);
  }
}
