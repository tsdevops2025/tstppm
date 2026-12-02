import { NextResponse } from "next/server";
import { emptyToNull, teamBodySchema } from "@/lib/pmbok";
import { jsonError, requireProject } from "@/lib/project-api";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ projectId: string }> };

const teamInclude = {
  members: {
    include: {
      stakeholder: {
        include: {
          organisation: { select: { id: true, name: true } },
          skills: { include: { skill: true } },
        },
      },
    },
    orderBy: { createdAt: "asc" as const },
  },
} as const;

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { projectId } = await context.params;
    const project = await requireProject(projectId);
    if (!project) return jsonError("Project not found", 404);

    const teams = await prisma.team.findMany({
      where: { projectId },
      orderBy: { name: "asc" },
      include: teamInclude,
    });
    return NextResponse.json({ project, teams });
  } catch (error) {
    console.error("list teams failed", error);
    return jsonError("Failed to list teams", 500);
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const { projectId } = await context.params;
    const project = await requireProject(projectId);
    if (!project) return jsonError("Project not found", 404);

    const parsed = teamBodySchema.safeParse(await request.json());
    if (!parsed.success) {
      return jsonError("Invalid team payload", 400, parsed.error.flatten());
    }

    const team = await prisma.team.create({
      data: {
        projectId,
        name: parsed.data.name,
        description: emptyToNull(parsed.data.description),
      },
      include: teamInclude,
    });
    return NextResponse.json(team, { status: 201 });
  } catch (error) {
    console.error("create team failed", error);
    return jsonError("Failed to create team", 500);
  }
}
