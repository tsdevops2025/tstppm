import { NextResponse } from "next/server";
import { emptyToNull, wbsCreateSchema } from "@/lib/pmbok";
import { jsonError, requireProject } from "@/lib/project-api";
import { prisma } from "@/lib/prisma";
import { allocateWbsCode, buildWbsTree, isScopeBaselineLocked } from "@/lib/wbs";

type RouteContext = { params: Promise<{ projectId: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { projectId } = await context.params;
    const project = await requireProject(projectId);
    if (!project) return jsonError("Project not found", 404);

    const [items, scopeLocked] = await Promise.all([
      prisma.wbsItem.findMany({ where: { projectId } }),
      isScopeBaselineLocked(prisma, projectId),
    ]);

    return NextResponse.json({
      project,
      scopeLocked,
      items,
      tree: buildWbsTree(items),
    });
  } catch (error) {
    console.error("list wbs failed", error);
    return jsonError("Failed to list WBS", 500);
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const { projectId } = await context.params;
    const project = await requireProject(projectId);
    if (!project) return jsonError("Project not found", 404);

    const parsed = wbsCreateSchema.safeParse(await request.json());
    if (!parsed.success) {
      return jsonError("Invalid WBS payload", 400, parsed.error.flatten());
    }

    const parentId = emptyToNull(parsed.data.parentId);
    const changeRequestId = emptyToNull(parsed.data.changeRequestId);
    const milestoneId = emptyToNull(parsed.data.milestoneId);

    const scopeLocked = await isScopeBaselineLocked(prisma, projectId);
    if (scopeLocked && !changeRequestId) {
      return jsonError(
        "Scope baseline is locked. Provide an approved change request to add WBS items.",
        409,
      );
    }

    if (changeRequestId) {
      const cr = await prisma.changeRequest.findFirst({
        where: { id: changeRequestId, projectId },
      });
      if (!cr) return jsonError("Change request not found", 400);
    }

    if (milestoneId) {
      const milestone = await prisma.milestone.findFirst({
        where: { id: milestoneId, projectId },
      });
      if (!milestone) return jsonError("Milestone not found", 400);
    }

    let allocated;
    try {
      allocated = await allocateWbsCode(prisma, projectId, parentId);
    } catch (error) {
      if (error instanceof Error && error.message === "PARENT_NOT_FOUND") {
        return jsonError("Parent WBS item not found", 400);
      }
      throw error;
    }

    const teamId = emptyToNull(parsed.data.teamId);
    if (teamId) {
      const team = await prisma.team.findFirst({ where: { id: teamId, projectId } });
      if (!team) return jsonError("Team not found", 400);
    }

    const item = await prisma.wbsItem.create({
      data: {
        projectId,
        parentId,
        code: allocated.code,
        name: parsed.data.name,
        description: emptyToNull(parsed.data.description),
        sortOrder: allocated.sortOrder,
        dictionaryDef: emptyToNull(parsed.data.dictionaryDef),
        acceptanceCriteria: emptyToNull(parsed.data.acceptanceCriteria),
        responsibleRole: emptyToNull(parsed.data.responsibleRole),
        changeRequestId,
        milestoneId,
        startDate: parsed.data.startDate ? new Date(parsed.data.startDate) : null,
        endDate: parsed.data.endDate ? new Date(parsed.data.endDate) : null,
        durationDays: parsed.data.durationDays ?? null,
        scheduleMode: parsed.data.scheduleMode,
        percentComplete: parsed.data.percentComplete,
        assigneeName: emptyToNull(parsed.data.assigneeName),
        teamId,
      },
    });

    return NextResponse.json(item, { status: 201 });
  } catch (error) {
    console.error("create wbs failed", error);
    return jsonError("Failed to create WBS item", 500);
  }
}
