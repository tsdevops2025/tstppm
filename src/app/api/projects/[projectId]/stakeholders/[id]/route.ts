import { NextResponse } from "next/server";
import {
  emptyToNull,
  projectStakeholderUpdateSchema,
} from "@/lib/stakeholders";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ projectId: string; id: string }> };

const linkInclude = {
  stakeholder: {
    include: {
      organisation: { select: { id: true, name: true } },
    },
  },
} as const;

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { projectId, id } = await context.params;
    const json = await request.json();
    const parsed = projectStakeholderUpdateSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid project stakeholder payload", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const existing = await prisma.projectStakeholder.findFirst({
      where: { id, projectId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Project stakeholder not found" }, { status: 404 });
    }

    const link = await prisma.projectStakeholder.update({
      where: { id },
      data: {
        role: parsed.data.role,
        notes:
          parsed.data.notes === undefined
            ? undefined
            : emptyToNull(parsed.data.notes),
        power: parsed.data.power,
        interest: parsed.data.interest,
        currentEngagement: parsed.data.currentEngagement,
        desiredEngagement: parsed.data.desiredEngagement,
        strategy:
          parsed.data.strategy === undefined
            ? undefined
            : emptyToNull(parsed.data.strategy),
      },
      include: linkInclude,
    });

    return NextResponse.json(link);
  } catch (error) {
    console.error("update project stakeholder failed", error);
    return NextResponse.json(
      { error: "Failed to update project stakeholder" },
      { status: 500 },
    );
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { projectId, id } = await context.params;
    const existing = await prisma.projectStakeholder.findFirst({
      where: { id, projectId },
    });
    if (!existing) {
      return NextResponse.json({ error: "Project stakeholder not found" }, { status: 404 });
    }

    await prisma.projectStakeholder.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("unlink project stakeholder failed", error);
    return NextResponse.json(
      { error: "Failed to remove project stakeholder" },
      { status: 500 },
    );
  }
}
