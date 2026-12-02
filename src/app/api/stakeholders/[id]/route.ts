import { NextResponse } from "next/server";
import { emptyToNull, stakeholderBodySchema } from "@/lib/stakeholders";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const stakeholder = await prisma.stakeholder.findUnique({
      where: { id },
      include: {
        organisation: { select: { id: true, name: true } },
        projectLinks: {
          include: {
            project: { select: { id: true, key: true, name: true } },
          },
          orderBy: { createdAt: "desc" },
        },
      },
    });
    if (!stakeholder) {
      return NextResponse.json({ error: "Stakeholder not found" }, { status: 404 });
    }
    return NextResponse.json(stakeholder);
  } catch (error) {
    console.error("get stakeholder failed", error);
    return NextResponse.json({ error: "Failed to load stakeholder" }, { status: 500 });
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const json = await request.json();
    const parsed = stakeholderBodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid stakeholder payload", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const existing = await prisma.stakeholder.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Stakeholder not found" }, { status: 404 });
    }

    const organisationId = emptyToNull(parsed.data.organisationId);
    if (organisationId) {
      const org = await prisma.organisation.findUnique({ where: { id: organisationId } });
      if (!org) {
        return NextResponse.json({ error: "Organisation not found" }, { status: 400 });
      }
    }

    const stakeholder = await prisma.stakeholder.update({
      where: { id },
      data: {
        name: parsed.data.name,
        email: emptyToNull(parsed.data.email),
        phone: emptyToNull(parsed.data.phone),
        title: emptyToNull(parsed.data.title),
        notes: emptyToNull(parsed.data.notes),
        classification: parsed.data.classification,
        organisationId,
      },
      include: {
        organisation: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json(stakeholder);
  } catch (error) {
    console.error("update stakeholder failed", error);
    return NextResponse.json({ error: "Failed to update stakeholder" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const existing = await prisma.stakeholder.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Stakeholder not found" }, { status: 404 });
    }

    await prisma.stakeholder.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("delete stakeholder failed", error);
    return NextResponse.json({ error: "Failed to delete stakeholder" }, { status: 500 });
  }
}
