import { NextResponse } from "next/server";
import { emptyToNull, teamMemberBodySchema } from "@/lib/pmbok";
import { jsonError } from "@/lib/project-api";
import { prisma } from "@/lib/prisma";

type RouteContext = {
  params: Promise<{ projectId: string; teamId: string; memberId: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { projectId, teamId, memberId } = await context.params;
    const parsed = teamMemberBodySchema
      .omit({ stakeholderId: true })
      .partial()
      .safeParse(await request.json());
    if (!parsed.success) {
      return jsonError("Invalid payload", 400, parsed.error.flatten());
    }

    const member = await prisma.teamMember.findFirst({
      where: { id: memberId, teamId, team: { projectId } },
    });
    if (!member) return jsonError("Team member not found", 404);

    const updated = await prisma.teamMember.update({
      where: { id: memberId },
      data: {
        roleTitle:
          parsed.data.roleTitle === undefined
            ? undefined
            : emptyToNull(parsed.data.roleTitle),
        allocationPct: parsed.data.allocationPct,
        notes:
          parsed.data.notes === undefined ? undefined : emptyToNull(parsed.data.notes),
      },
      include: {
        stakeholder: {
          include: {
            organisation: { select: { id: true, name: true } },
            skills: { include: { skill: true } },
          },
        },
      },
    });
    return NextResponse.json(updated);
  } catch (error) {
    console.error("update team member failed", error);
    return jsonError("Failed to update team member", 500);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { projectId, teamId, memberId } = await context.params;
    const member = await prisma.teamMember.findFirst({
      where: { id: memberId, teamId, team: { projectId } },
    });
    if (!member) return jsonError("Team member not found", 404);
    await prisma.teamMember.delete({ where: { id: memberId } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("delete team member failed", error);
    return jsonError("Failed to delete team member", 500);
  }
}
