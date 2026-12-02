import { NextResponse } from "next/server";
import { emptyToNull, organisationBodySchema } from "@/lib/stakeholders";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const organisations = await prisma.organisation.findMany({
      orderBy: { name: "asc" },
      include: {
        _count: { select: { stakeholders: true } },
      },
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

    const organisation = await prisma.organisation.create({
      data: {
        name: parsed.data.name,
        description: emptyToNull(parsed.data.description),
        website: emptyToNull(parsed.data.website),
      },
    });

    return NextResponse.json(organisation, { status: 201 });
  } catch (error) {
    console.error("create organisation failed", error);
    return NextResponse.json({ error: "Failed to create organisation" }, { status: 500 });
  }
}
