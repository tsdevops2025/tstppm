import { NextResponse } from "next/server";
import { emptyToNull, organisationTagBodySchema } from "@/lib/stakeholders";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ id: string }> };

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const json = await request.json();
    const parsed = organisationTagBodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid organisation tag payload", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const existing = await prisma.organisationTypeTag.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Organisation tag not found" }, { status: 404 });
    }

    const clash = await prisma.organisationTypeTag.findFirst({
      where: { id: { not: id }, name: parsed.data.name },
    });
    if (clash) {
      return NextResponse.json({ error: "Tag name already exists" }, { status: 409 });
    }

    const tag = await prisma.organisationTypeTag.update({
      where: { id },
      data: {
        name: parsed.data.name,
        description: emptyToNull(parsed.data.description),
      },
    });

    return NextResponse.json(tag);
  } catch (error) {
    console.error("update organisation tag failed", error);
    return NextResponse.json({ error: "Failed to update organisation tag" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const existing = await prisma.organisationTypeTag.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Organisation tag not found" }, { status: 404 });
    }

    await prisma.organisationTypeTag.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("delete organisation tag failed", error);
    return NextResponse.json({ error: "Failed to delete organisation tag" }, { status: 500 });
  }
}
