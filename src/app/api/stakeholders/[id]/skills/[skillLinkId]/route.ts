import { NextResponse } from "next/server";
import { emptyToNull } from "@/lib/pmbok";
import { jsonError } from "@/lib/project-api";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

type RouteContext = { params: Promise<{ id: string; skillLinkId: string }> };

const updateSchema = z.object({
  level: z.string().trim().max(60).optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
});

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { id, skillLinkId } = await context.params;
    const parsed = updateSchema.safeParse(await request.json());
    if (!parsed.success) {
      return jsonError("Invalid payload", 400, parsed.error.flatten());
    }
    const link = await prisma.stakeholderSkill.findFirst({
      where: { id: skillLinkId, stakeholderId: id },
    });
    if (!link) return jsonError("Stakeholder skill not found", 404);

    const updated = await prisma.stakeholderSkill.update({
      where: { id: skillLinkId },
      data: {
        level:
          parsed.data.level === undefined ? undefined : emptyToNull(parsed.data.level),
        notes:
          parsed.data.notes === undefined ? undefined : emptyToNull(parsed.data.notes),
      },
      include: { skill: true },
    });
    return NextResponse.json(updated);
  } catch (error) {
    console.error("update stakeholder skill failed", error);
    return jsonError("Failed to update stakeholder skill", 500);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { id, skillLinkId } = await context.params;
    const link = await prisma.stakeholderSkill.findFirst({
      where: { id: skillLinkId, stakeholderId: id },
    });
    if (!link) return jsonError("Stakeholder skill not found", 404);
    await prisma.stakeholderSkill.delete({ where: { id: skillLinkId } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("delete stakeholder skill failed", error);
    return jsonError("Failed to delete stakeholder skill", 500);
  }
}
