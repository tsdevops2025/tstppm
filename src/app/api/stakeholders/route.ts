import { NextResponse } from "next/server";
import { emptyToNull, stakeholderBodySchema } from "@/lib/stakeholders";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const organisationId = searchParams.get("organisationId");

    const stakeholders = await prisma.stakeholder.findMany({
      where: organisationId ? { organisationId } : undefined,
      orderBy: { name: "asc" },
      include: {
        organisation: { select: { id: true, name: true } },
        _count: { select: { projectLinks: true } },
      },
    });
    return NextResponse.json(stakeholders);
  } catch (error) {
    console.error("list stakeholders failed", error);
    return NextResponse.json({ error: "Failed to list stakeholders" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const json = await request.json();
    const parsed = stakeholderBodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid stakeholder payload", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const organisationId = emptyToNull(parsed.data.organisationId);
    if (organisationId) {
      const org = await prisma.organisation.findUnique({ where: { id: organisationId } });
      if (!org) {
        return NextResponse.json({ error: "Organisation not found" }, { status: 400 });
      }
    }

    const stakeholder = await prisma.stakeholder.create({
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

    return NextResponse.json(stakeholder, { status: 201 });
  } catch (error) {
    console.error("create stakeholder failed", error);
    return NextResponse.json({ error: "Failed to create stakeholder" }, { status: 500 });
  }
}
