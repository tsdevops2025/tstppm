import { NextResponse } from "next/server";
import { emptyToNull, skillBodySchema } from "@/lib/pmbok";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const parsed = skillBodySchema.partial().safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid skill payload", details: parsed.error.flatten() },
        { status: 400 },
      );
    }
    const existing = await prisma.skill.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Skill not found" }, { status: 404 });
    }
    const skill = await prisma.skill.update({
      where: { id },
      data: {
        name: parsed.data.name,
        description:
          parsed.data.description === undefined
            ? undefined
            : emptyToNull(parsed.data.description),
      },
    });
    return NextResponse.json(skill);
  } catch (error) {
    console.error("update skill failed", error);
    return NextResponse.json({ error: "Failed to update skill" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    await prisma.skill.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("delete skill failed", error);
    return NextResponse.json({ error: "Failed to delete skill" }, { status: 500 });
  }
}
