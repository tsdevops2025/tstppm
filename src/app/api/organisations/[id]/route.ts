import { NextResponse } from "next/server";
import { emptyToNull, organisationBodySchema } from "@/lib/stakeholders";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const organisation = await prisma.organisation.findUnique({
      where: { id },
      include: {
        stakeholders: { orderBy: { name: "asc" } },
        _count: { select: { stakeholders: true } },
      },
    });
    if (!organisation) {
      return NextResponse.json({ error: "Organisation not found" }, { status: 404 });
    }
    return NextResponse.json(organisation);
  } catch (error) {
    console.error("get organisation failed", error);
    return NextResponse.json({ error: "Failed to load organisation" }, { status: 500 });
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const json = await request.json();
    const parsed = organisationBodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid organisation payload", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const existing = await prisma.organisation.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Organisation not found" }, { status: 404 });
    }

    const organisation = await prisma.organisation.update({
      where: { id },
      data: {
        name: parsed.data.name,
        description: emptyToNull(parsed.data.description),
        website: emptyToNull(parsed.data.website),
      },
    });

    return NextResponse.json(organisation);
  } catch (error) {
    console.error("update organisation failed", error);
    return NextResponse.json({ error: "Failed to update organisation" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const existing = await prisma.organisation.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Organisation not found" }, { status: 404 });
    }

    await prisma.organisation.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("delete organisation failed", error);
    return NextResponse.json({ error: "Failed to delete organisation" }, { status: 500 });
  }
}
