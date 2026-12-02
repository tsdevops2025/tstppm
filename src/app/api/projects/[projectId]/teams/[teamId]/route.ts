import { NextResponse } from "next/server";
import { emptyToNull, teamBodySchema } from "@/lib/pmbok";
import { jsonError, requireProject } from "@/lib/project-api";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ projectId: string; teamId: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { projectId, teamId } = await context.params;
    const project = await requireProject(projectId);
    if (!project) return jsonError("Project not found", 404);

    const parsed = teamBodySchema.partial().safeParse(await request.json());
    if (!parsed.success) {
      return jsonError("Invalid team payload", 400, parsed.error.flatten());
    }

    const team = await prisma.team.findFirst({ where: { id: teamId, projectId } });
    if (!team) return jsonError("Team not found", 404);

    const updated = await prisma.team.update({
      where: { id: teamId },
      data: {
        name: parsed.data.name,
        description:
          parsed.data.description === undefined
            ? undefined
            : emptyToNull(parsed.data.description),
      },
    });
    return NextResponse.json(updated);
  } catch (error) {
    console.error("update team failed", error);
    return jsonError("Failed to update team", 500);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { projectId, teamId } = await context.params;
    const team = await prisma.team.findFirst({ where: { id: teamId, projectId } });
    if (!team) return jsonError("Team not found", 404);
    await prisma.team.delete({ where: { id: teamId } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("delete team failed", error);
    return jsonError("Failed to delete team", 500);
  }
}
