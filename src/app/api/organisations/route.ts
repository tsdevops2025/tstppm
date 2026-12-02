import { NextResponse } from "next/server";
import { emptyToNull, organisationBodySchema } from "@/lib/stakeholders";
import { prisma } from "@/lib/prisma";

const organisationInclude = {
  typeTags: { include: { tag: true } },
  _count: { select: { stakeholders: true, products: true, projects: true } },
} as const;

export async function GET() {
  try {
    const organisations = await prisma.organisation.findMany({
      orderBy: { name: "asc" },
      include: organisationInclude,
    });
    return NextResponse.json(organisations);
  } catch (error) {
    console.error("list organisations failed", error);
    return NextResponse.json({ error: "Failed to list organisations" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const json = await request.json();
    const parsed = organisationBodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid organisation payload", details: parsed.error.flatten() },
        { status: 400 },
      );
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

    const organisation = await prisma.organisation.create({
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

    return NextResponse.json(organisation, { status: 201 });
  } catch (error) {
    console.error("create organisation failed", error);
    return NextResponse.json({ error: "Failed to create organisation" }, { status: 500 });
  }
}
