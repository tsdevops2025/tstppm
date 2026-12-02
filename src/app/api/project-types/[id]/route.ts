import { NextResponse } from "next/server";
import { emptyToNull, projectTypeBodySchema, slugify } from "@/lib/stakeholders";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const projectType = await prisma.projectType.findUnique({
      where: { id },
      include: { _count: { select: { projects: true } } },
    });
    if (!projectType) {
      return NextResponse.json({ error: "Project type not found" }, { status: 404 });
    }
    return NextResponse.json(projectType);
  } catch (error) {
    console.error("get project type failed", error);
    return NextResponse.json({ error: "Failed to load project type" }, { status: 500 });
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const json = await request.json();
    const parsed = projectTypeBodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid project type payload", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const existing = await prisma.projectType.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Project type not found" }, { status: 404 });
    }

    const slug = parsed.data.slug?.trim() || slugify(parsed.data.name);
    const clash = await prisma.projectType.findFirst({
      where: {
        id: { not: id },
        OR: [{ name: parsed.data.name }, { slug }],
      },
    });
    if (clash) {
      return NextResponse.json({ error: "Project type name or slug already exists" }, { status: 409 });
    }

    const projectType = await prisma.projectType.update({
      where: { id },
      data: {
        name: parsed.data.name,
        slug,
        description: emptyToNull(parsed.data.description),
        mainRefKind: parsed.data.mainRefKind,
        sortOrder: parsed.data.sortOrder ?? existing.sortOrder,
      },
    });

    return NextResponse.json(projectType);
  } catch (error) {
    console.error("update project type failed", error);
    return NextResponse.json({ error: "Failed to update project type" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const existing = await prisma.projectType.findUnique({
      where: { id },
      include: { _count: { select: { projects: true } } },
    });
    if (!existing) {
      return NextResponse.json({ error: "Project type not found" }, { status: 404 });
    }
    if (existing._count.projects > 0) {
      return NextResponse.json(
        { error: "Cannot delete a project type that is in use" },
        { status: 409 },
      );
    }

    await prisma.projectType.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("delete project type failed", error);
    return NextResponse.json({ error: "Failed to delete project type" }, { status: 500 });
  }
}
