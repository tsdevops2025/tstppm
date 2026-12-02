import { NextResponse } from "next/server";
import { emptyToNull, stakeholderSkillBodySchema } from "@/lib/pmbok";
import { jsonError } from "@/lib/project-api";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const stakeholder = await prisma.stakeholder.findUnique({ where: { id } });
    if (!stakeholder) return jsonError("Stakeholder not found", 404);

    const skills = await prisma.stakeholderSkill.findMany({
      where: { stakeholderId: id },
      include: { skill: true },
      orderBy: { createdAt: "asc" },
    });
    return NextResponse.json(skills);
  } catch (error) {
    console.error("list stakeholder skills failed", error);
    return jsonError("Failed to list stakeholder skills", 500);
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const parsed = stakeholderSkillBodySchema.safeParse(await request.json());
    if (!parsed.success) {
      return jsonError("Invalid stakeholder skill payload", 400, parsed.error.flatten());
    }

    const stakeholder = await prisma.stakeholder.findUnique({ where: { id } });
    if (!stakeholder) return jsonError("Stakeholder not found", 404);

    const skill = await prisma.skill.findUnique({ where: { id: parsed.data.skillId } });
    if (!skill) return jsonError("Skill not found", 400);

    const existing = await prisma.stakeholderSkill.findUnique({
      where: {
        stakeholderId_skillId: { stakeholderId: id, skillId: parsed.data.skillId },
      },
    });
    if (existing) return jsonError("Skill already linked to stakeholder", 409);

    const link = await prisma.stakeholderSkill.create({
      data: {
        stakeholderId: id,
        skillId: parsed.data.skillId,
        level: emptyToNull(parsed.data.level),
        notes: emptyToNull(parsed.data.notes),
      },
      include: { skill: true },
    });
    return NextResponse.json(link, { status: 201 });
  } catch (error) {
    console.error("add stakeholder skill failed", error);
    return jsonError("Failed to add stakeholder skill", 500);
  }
}
