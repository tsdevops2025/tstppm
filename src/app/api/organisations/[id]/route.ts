import { NextResponse } from "next/server";
import { emptyToNull, organisationBodySchema } from "@/lib/stakeholders";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ id: string }> };

const organisationInclude = {
  typeTags: { include: { tag: true } },
  stakeholders: { orderBy: { name: "asc" as const } },
  _count: { select: { stakeholders: true, products: true, projects: true } },
};

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const organisation = await prisma.organisation.findUnique({
      where: { id },
      include: organisationInclude,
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

    const tagIds = parsed.data.tagIds ?? [];
    if (tagIds.length > 0) {
      const tags = await prisma.organisationTypeTag.findMany({
        where: { id: { in: tagIds } },
        select: { id: true },
      });
      if (tags.length !== tagIds.length) {
        return NextResponse.json({ error: "One or more organisation tags were not found" }, { status: 400 });
      }
    }

    const organisation = await prisma.$transaction(async (tx) => {
      await tx.organisationTypeTagLink.deleteMany({ where: { organisationId: id } });
      return tx.organisation.update({
        where: { id },
        data: {
          name: parsed.data.name,
          description: emptyToNull(parsed.data.description),
          website: emptyToNull(parsed.data.website),
          typeTags: {
            create: tagIds.map((tagId) => ({ tagId })),
          },
        },
        include: organisationInclude,
      });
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
