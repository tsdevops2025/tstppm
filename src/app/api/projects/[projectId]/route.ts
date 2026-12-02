import { NextResponse } from "next/server";
import {
  emptyToNull,
  formatValidationError,
  projectUpdateSchema,
  resolveProjectMainRefs,
  type ProjectMainRefKindValue,
} from "@/lib/stakeholders";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ projectId: string }> };

const projectInclude = {
  projectType: true,
  organisation: { select: { id: true, name: true } },
  product: { select: { id: true, name: true } },
  _count: { select: { stakeholders: true, members: true, issues: true } },
} as const;

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { projectId } = await context.params;
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: projectInclude,
    });
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }
    return NextResponse.json(project);
  } catch (error) {
    console.error("get project failed", error);
    return NextResponse.json({ error: "Failed to load project" }, { status: 500 });
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { projectId } = await context.params;
    const json = await request.json();
    const parsed = projectUpdateSchema.safeParse(json);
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

    const existing = await prisma.project.findUnique({ where: { id: projectId } });
    if (!existing) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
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

    const project = await prisma.project.update({
      where: { id: projectId },
      data: {
        name: parsed.data.name,
        description: emptyToNull(parsed.data.description),
        projectTypeId,
        organisationId: refs.organisationId,
        productId: refs.productId,
      },
      include: projectInclude,
    });

    return NextResponse.json(project);
  } catch (error) {
    console.error("update project failed", error);
    return NextResponse.json({ error: "Failed to update project" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { projectId } = await context.params;
    const existing = await prisma.project.findUnique({ where: { id: projectId } });
    if (!existing) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    await prisma.project.delete({ where: { id: projectId } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("delete project failed", error);
    return NextResponse.json({ error: "Failed to delete project" }, { status: 500 });
  }
}
