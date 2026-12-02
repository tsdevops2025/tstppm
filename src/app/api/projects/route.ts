import { NextResponse } from "next/server";
import {
  emptyToNull,
  formatValidationError,
  projectCreateSchema,
  resolveProjectMainRefs,
  type ProjectMainRefKindValue,
} from "@/lib/stakeholders";
import { prisma } from "@/lib/prisma";

const projectInclude = {
  projectType: true,
  organisation: { select: { id: true, name: true } },
  product: { select: { id: true, name: true } },
  _count: { select: { stakeholders: true, members: true, issues: true } },
} as const;

export async function GET() {
  try {
    const projects = await prisma.project.findMany({
      orderBy: { name: "asc" },
      include: projectInclude,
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
      const details = parsed.error.flatten();
      return NextResponse.json(
        {
          error: formatValidationError("Invalid project payload", details),
          details,
        },
        { status: 400 },
      );
    }

    const key = parsed.data.key.toUpperCase();
    const existing = await prisma.project.findUnique({ where: { key } });
    if (existing) {
      return NextResponse.json({ error: "Project key already exists" }, { status: 409 });
    }

    const projectTypeId = emptyToNull(parsed.data.projectTypeId);
    let mainRefKind: ProjectMainRefKindValue = "NONE";
    if (projectTypeId) {
      const projectType = await prisma.projectType.findUnique({ where: { id: projectTypeId } });
      if (!projectType) {
        return NextResponse.json({ error: "Project type not found" }, { status: 400 });
      }
      mainRefKind = projectType.mainRefKind as ProjectMainRefKindValue;
    }

    const refs = resolveProjectMainRefs({
      mainRefKind,
      organisationId: emptyToNull(parsed.data.organisationId),
      productId: emptyToNull(parsed.data.productId),
    });
    if (refs.error) {
      return NextResponse.json({ error: refs.error }, { status: 400 });
    }

    if (refs.organisationId) {
      const org = await prisma.organisation.findUnique({ where: { id: refs.organisationId } });
      if (!org) {
        return NextResponse.json({ error: "Organisation not found" }, { status: 400 });
      }
    }
    if (refs.productId) {
      const product = await prisma.product.findUnique({ where: { id: refs.productId } });
      if (!product) {
        return NextResponse.json({ error: "Product not found" }, { status: 400 });
      }
    }

    const project = await prisma.project.create({
      data: {
        key,
        name: parsed.data.name,
        description: emptyToNull(parsed.data.description),
        projectTypeId,
        organisationId: refs.organisationId,
        productId: refs.productId,
      },
      include: projectInclude,
    });

    return NextResponse.json(project, { status: 201 });
  } catch (error) {
    console.error("create project failed", error);
    return NextResponse.json({ error: "Failed to create project" }, { status: 500 });
  }
}
