import { NextResponse } from "next/server";
import { emptyToNull, projectTypeBodySchema, slugify } from "@/lib/stakeholders";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const types = await prisma.projectType.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: { _count: { select: { projects: true } } },
    });
    return NextResponse.json(types);
  } catch (error) {
    console.error("list project types failed", error);
    return NextResponse.json({ error: "Failed to list project types" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const json = await request.json();
    const parsed = projectTypeBodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid project type payload", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const slug = parsed.data.slug?.trim() || slugify(parsed.data.name);
    if (!slug) {
      return NextResponse.json({ error: "Could not derive a slug from the name" }, { status: 400 });
    }

    const clash = await prisma.projectType.findFirst({
      where: { OR: [{ name: parsed.data.name }, { slug }] },
    });
    if (clash) {
      return NextResponse.json({ error: "Project type name or slug already exists" }, { status: 409 });
    }

    const projectType = await prisma.projectType.create({
      data: {
        name: parsed.data.name,
        slug,
        description: emptyToNull(parsed.data.description),
        mainRefKind: parsed.data.mainRefKind,
        sortOrder: parsed.data.sortOrder ?? 100,
      },
    });

    return NextResponse.json(projectType, { status: 201 });
  } catch (error) {
    console.error("create project type failed", error);
    return NextResponse.json({ error: "Failed to create project type" }, { status: 500 });
  }
}
