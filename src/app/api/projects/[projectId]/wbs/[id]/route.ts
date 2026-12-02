import { NextResponse } from "next/server";
import { emptyToNull, parseOptionalDate, wbsUpdateSchema } from "@/lib/pmbok";
import { jsonError } from "@/lib/project-api";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ projectId: string; id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { projectId, id } = await context.params;
    const parsed = wbsUpdateSchema.safeParse(await request.json());
    if (!parsed.success) {
      return jsonError("Invalid WBS payload", 400, parsed.error.flatten());
    }

    const item = await prisma.wbsItem.findFirst({ where: { id, projectId } });
    if (!item) return jsonError("WBS item not found", 404);

    const milestoneId =
      parsed.data.milestoneId === undefined
        ? undefined
        : emptyToNull(parsed.data.milestoneId);

    if (milestoneId) {
      const milestone = await prisma.milestone.findFirst({
        where: { id: milestoneId, projectId },
      });
      if (!milestone) return jsonError("Milestone not found", 400);
    }

    const teamId =
      parsed.data.teamId === undefined ? undefined : emptyToNull(parsed.data.teamId);
    if (teamId) {
      const team = await prisma.team.findFirst({ where: { id: teamId, projectId } });
      if (!team) return jsonError("Team not found", 400);
    }

    const updated = await prisma.wbsItem.update({
      where: { id },
      data: {
        name: parsed.data.name,
        description:
          parsed.data.description === undefined
            ? undefined
            : emptyToNull(parsed.data.description),
        dictionaryDef:
          parsed.data.dictionaryDef === undefined
            ? undefined
            : emptyToNull(parsed.data.dictionaryDef),
        acceptanceCriteria:
          parsed.data.acceptanceCriteria === undefined
            ? undefined
            : emptyToNull(parsed.data.acceptanceCriteria),
        responsibleRole:
          parsed.data.responsibleRole === undefined
            ? undefined
            : emptyToNull(parsed.data.responsibleRole),
        milestoneId,
        sortOrder: parsed.data.sortOrder,
        startDate:
          parsed.data.startDate === undefined
            ? undefined
            : (parseOptionalDate(parsed.data.startDate) ?? null),
        endDate:
          parsed.data.endDate === undefined
            ? undefined
            : (parseOptionalDate(parsed.data.endDate) ?? null),
        durationDays:
          parsed.data.durationDays === undefined
            ? undefined
            : parsed.data.durationDays,
        scheduleMode: parsed.data.scheduleMode,
        percentComplete: parsed.data.percentComplete,
        assigneeName:
          parsed.data.assigneeName === undefined
            ? undefined
            : emptyToNull(parsed.data.assigneeName),
        teamId,
      },
    });
    return NextResponse.json(updated);
  } catch (error) {
    console.error("update wbs failed", error);
    return jsonError("Failed to update WBS item", 500);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { projectId, id } = await context.params;
    const item = await prisma.wbsItem.findFirst({ where: { id, projectId } });
    if (!item) return jsonError("WBS item not found", 404);
    await prisma.wbsItem.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("delete wbs failed", error);
    return jsonError("Failed to delete WBS item", 500);
  }
}
