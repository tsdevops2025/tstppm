import { NextResponse } from "next/server";
import { crossLinkBodySchema, emptyToNull } from "@/lib/pmbok";
import { jsonError, requireProject } from "@/lib/project-api";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ projectId: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { projectId } = await context.params;
    const project = await requireProject(projectId);
    if (!project) return jsonError("Project not found", 404);
    const links = await prisma.crossLink.findMany({
      where: { projectId },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ project, links });
  } catch (error) {
    console.error("list cross links failed", error);
    return jsonError("Failed to list cross links", 500);
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const { projectId } = await context.params;
    const project = await requireProject(projectId);
    if (!project) return jsonError("Project not found", 404);

    const parsed = crossLinkBodySchema.safeParse(await request.json());
    if (!parsed.success) {
      return jsonError("Invalid cross-link payload", 400, parsed.error.flatten());
    }

    const link = await prisma.crossLink.create({
      data: {
        projectId,
        fromType: parsed.data.fromType,
        fromId: parsed.data.fromId,
        toType: parsed.data.toType,
        toId: parsed.data.toId,
        note: emptyToNull(parsed.data.note),
      },
    });
    return NextResponse.json(link, { status: 201 });
  } catch (error) {
    console.error("create cross link failed", error);
    return jsonError("Failed to create cross link", 500);
  }
}
