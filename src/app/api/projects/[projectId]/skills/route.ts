import { NextResponse } from "next/server";
import { emptyToNull, projectSkillBodySchema } from "@/lib/pmbok";
import { jsonError, requireProject } from "@/lib/project-api";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ projectId: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { projectId } = await context.params;
    const project = await requireProject(projectId);
    if (!project) return jsonError("Project not found", 404);

    const skills = await prisma.projectSkill.findMany({
      where: { projectId },
      include: { skill: true },
      orderBy: { createdAt: "asc" },
    });
    return NextResponse.json({ project, skills });
  } catch (error) {
    console.error("list project skills failed", error);
    return jsonError("Failed to list project skills", 500);
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const { projectId } = await context.params;
    const project = await requireProject(projectId);
    if (!project) return jsonError("Project not found", 404);

    const parsed = projectSkillBodySchema.safeParse(await request.json());
    if (!parsed.success) {
      return jsonError("Invalid project skill payload", 400, parsed.error.flatten());
    }

    const skill = await prisma.skill.findUnique({ where: { id: parsed.data.skillId } });
    if (!skill) return jsonError("Skill not found", 400);

    const existing = await prisma.projectSkill.findUnique({
      where: { projectId_skillId: { projectId, skillId: parsed.data.skillId } },
    });
    if (existing) return jsonError("Skill already on project", 409);

    const link = await prisma.projectSkill.create({
      data: {
        projectId,
        skillId: parsed.data.skillId,
        required: parsed.data.required,
        source: "manual",
        notes: emptyToNull(parsed.data.notes),
      },
      include: { skill: true },
    });
    return NextResponse.json(link, { status: 201 });
  } catch (error) {
    console.error("add project skill failed", error);
    return jsonError("Failed to add project skill", 500);
  }
}
