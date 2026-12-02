import { NextResponse } from "next/server";
import { emptyToNull, organisationTagBodySchema } from "@/lib/stakeholders";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const tags = await prisma.organisationTypeTag.findMany({
      orderBy: { name: "asc" },
      include: { _count: { select: { organisations: true } } },
    });
    return NextResponse.json(tags);
  } catch (error) {
    console.error("list organisation tags failed", error);
    return NextResponse.json({ error: "Failed to list organisation tags" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const json = await request.json();
    const parsed = organisationTagBodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid organisation tag payload", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const existing = await prisma.organisationTypeTag.findUnique({
      where: { name: parsed.data.name },
    });
    if (existing) {
      return NextResponse.json({ error: "Tag name already exists" }, { status: 409 });
    }

    const tag = await prisma.organisationTypeTag.create({
      data: {
        name: parsed.data.name,
        description: emptyToNull(parsed.data.description),
      },
    });

    return NextResponse.json(tag, { status: 201 });
  } catch (error) {
    console.error("create organisation tag failed", error);
    return NextResponse.json({ error: "Failed to create organisation tag" }, { status: 500 });
  }
}
