import { NextResponse } from "next/server";
import { dodChecklistBodySchema, emptyToNull } from "@/lib/pmbok";
import { jsonError, requireProject } from "@/lib/project-api";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ projectId: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { projectId } = await context.params;
    const project = await requireProject(projectId);
    if (!project) return jsonError("Project not found", 404);
    const checklists = await prisma.dodChecklist.findMany({
      where: { projectId },
      include: { items: { orderBy: { sortOrder: "asc" } } },
      orderBy: { createdAt: "asc" },
    });
    return NextResponse.json({ project, checklists });
  } catch (error) {
    console.error("list dod failed", error);
    return jsonError("Failed to list DoD checklists", 500);
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const { projectId } = await context.params;
    const project = await requireProject(projectId);
    if (!project) return jsonError("Project not found", 404);

    const parsed = dodChecklistBodySchema.safeParse(await request.json());
    if (!parsed.success) {
      return jsonError("Invalid DoD payload", 400, parsed.error.flatten());
    }

    const checklist = await prisma.dodChecklist.create({
      data: {
        projectId,
        name: parsed.data.name,
        description: emptyToNull(parsed.data.description),
        items: {
          create: parsed.data.items.map((item, index) => ({
            text: item.text,
            sortOrder: index,
          })),
        },
      },
      include: { items: { orderBy: { sortOrder: "asc" } } },
    });
    return NextResponse.json(checklist, { status: 201 });
  } catch (error) {
    console.error("create dod failed", error);
    return jsonError("Failed to create DoD checklist", 500);
  }
}
