import { NextResponse } from "next/server";
import { emptyToNull, teamMemberBodySchema } from "@/lib/pmbok";
import { jsonError, requireProject } from "@/lib/project-api";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ projectId: string; teamId: string }> };

/**
 * Add a stakeholder as a team member.
 * Attaches their skills onto the project as ProjectSkill (required).
 */
export async function POST(request: Request, context: RouteContext) {
  try {
    const { projectId, teamId } = await context.params;
    const project = await requireProject(projectId);
    if (!project) return jsonError("Project not found", 404);

    const team = await prisma.team.findFirst({ where: { id: teamId, projectId } });
    if (!team) return jsonError("Team not found", 404);

    const parsed = teamMemberBodySchema.safeParse(await request.json());
    if (!parsed.success) {
      return jsonError("Invalid team member payload", 400, parsed.error.flatten());
    }

    const stakeholder = await prisma.stakeholder.findUnique({
      where: { id: parsed.data.stakeholderId },
      include: { skills: true },
    });
    if (!stakeholder) return jsonError("Stakeholder not found", 400);

    const existing = await prisma.teamMember.findUnique({
      where: {
        teamId_stakeholderId: {
          teamId,
          stakeholderId: parsed.data.stakeholderId,
        },
      },
    });
    if (existing) return jsonError("Stakeholder already on this team", 409);

    const member = await prisma.$transaction(async (tx) => {
      const created = await tx.teamMember.create({
        data: {
          teamId,
          stakeholderId: parsed.data.stakeholderId,
          roleTitle: emptyToNull(parsed.data.roleTitle),
          allocationPct: parsed.data.allocationPct,
          notes: emptyToNull(parsed.data.notes),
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

      for (const skill of stakeholder.skills) {
        await tx.projectSkill.upsert({
          where: {
            projectId_skillId: { projectId, skillId: skill.skillId },
          },
          create: {
            projectId,
            skillId: skill.skillId,
            required: true,
            source: "team-member",
            notes: `From ${stakeholder.name}`,
          },
          update: {
            required: true,
            source: "team-member",
          },
        });
      }

      return created;
    });

    return NextResponse.json(member, { status: 201 });
  } catch (error) {
    console.error("add team member failed", error);
    return jsonError("Failed to add team member", 500);
  }
}
