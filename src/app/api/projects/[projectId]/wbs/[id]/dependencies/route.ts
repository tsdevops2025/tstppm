import { NextResponse } from "next/server";
import { wbsDepBodySchema } from "@/lib/pmbok";
import { jsonError, requireProject } from "@/lib/project-api";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ projectId: string; id: string }> };

export async function POST(request: Request, context: RouteContext) {
  try {
    const { projectId, id } = await context.params;
    const project = await requireProject(projectId);
    if (!project) return jsonError("Project not found", 404);

    const item = await prisma.wbsItem.findFirst({ where: { id, projectId } });
    if (!item) return jsonError("WBS item not found", 404);

    const parsed = wbsDepBodySchema.safeParse(await request.json());
    if (!parsed.success) {
      return jsonError("Invalid dependency payload", 400, parsed.error.flatten());
    }

    if (parsed.data.dependsOnId === id) {
      return jsonError("WBS item cannot depend on itself", 400);
    }

    const dependsOn = await prisma.wbsItem.findFirst({
      where: { id: parsed.data.dependsOnId, projectId },
    });
    if (!dependsOn) return jsonError("Prerequisite WBS item not found", 400);

    const dep = await prisma.wbsDependency.create({
      data: {
        wbsItemId: id,
        dependsOnId: parsed.data.dependsOnId,
        type: parsed.data.type,
        lagDays: parsed.data.lagDays,
      },
    });
    return NextResponse.json(dep, { status: 201 });
  } catch (error) {
    console.error("create wbs dependency failed", error);
    return jsonError("Failed to create WBS dependency", 500);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    const { projectId, id } = await context.params;
    const project = await requireProject(projectId);
    if (!project) return jsonError("Project not found", 404);

    const item = await prisma.wbsItem.findFirst({ where: { id, projectId } });
    if (!item) return jsonError("WBS item not found", 404);

    const url = new URL(request.url);
    const depId = url.searchParams.get("depId");
    const dependsOnId = url.searchParams.get("dependsOnId");

    if (depId) {
      await prisma.wbsDependency.deleteMany({
        where: { id: depId, wbsItemId: id },
      });
    } else if (dependsOnId) {
      await prisma.wbsDependency.deleteMany({
        where: { wbsItemId: id, dependsOnId },
      });
    } else {
      return jsonError("Provide depId or dependsOnId", 400);
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("delete wbs dependency failed", error);
    return jsonError("Failed to delete WBS dependency", 500);
  }
}
