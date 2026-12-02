import { NextResponse } from "next/server";
import { emptyToNull, projectCreateSchema } from "@/lib/stakeholders";
import { prisma } from "@/lib/prisma";

/** Minimal project list/create so stakeholders can be linked before full Projects CRUD. */
export async function GET() {
  try {
    const projects = await prisma.project.findMany({
      orderBy: { name: "asc" },
      include: {
        _count: { select: { stakeholders: true, members: true, issues: true } },
      },
    });
    return NextResponse.json(projects);
  } catch (error) {
    console.error("list projects failed", error);
    return NextResponse.json({ error: "Failed to list projects" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const json = await request.json();
    const parsed = projectCreateSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid project payload", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const key = parsed.data.key.toUpperCase();
    const existing = await prisma.project.findUnique({ where: { key } });
    if (existing) {
      return NextResponse.json({ error: "Project key already exists" }, { status: 409 });
    }

    const project = await prisma.project.create({
      data: {
        key,
        name: parsed.data.name,
        description: emptyToNull(parsed.data.description),
      },
    });

    return NextResponse.json(project, { status: 201 });
  } catch (error) {
    console.error("create project failed", error);
    return NextResponse.json({ error: "Failed to create project" }, { status: 500 });
  }
}
