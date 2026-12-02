import { NextResponse } from "next/server";
import type { Prisma } from "@/generated/prisma/client";
import { emptyToNull, savedViewBodySchema } from "@/lib/pmbok";
import { jsonError } from "@/lib/project-api";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const projectId = url.searchParams.get("projectId");
    const views = await prisma.savedScheduleView.findMany({
      where: projectId
        ? { OR: [{ projectId }, { projectId: null }] }
        : {},
      orderBy: { name: "asc" },
    });
    return NextResponse.json({ views });
  } catch (error) {
    console.error("list saved views failed", error);
    return jsonError("Failed to list saved views", 500);
  }
}

export async function POST(request: Request) {
  try {
    const parsed = savedViewBodySchema.safeParse(await request.json());
    if (!parsed.success) {
      return jsonError("Invalid saved view payload", 400, parsed.error.flatten());
    }

    const projectId = emptyToNull(parsed.data.projectId);
    if (projectId) {
      const project = await prisma.project.findFirst({ where: { id: projectId } });
      if (!project) return jsonError("Project not found", 404);
    }

    const view = await prisma.savedScheduleView.create({
      data: {
        name: parsed.data.name,
        lens: parsed.data.lens,
        filters: parsed.data.filters as Prisma.InputJsonValue,
        projectId,
      },
    });
    return NextResponse.json(view, { status: 201 });
  } catch (error) {
    console.error("create saved view failed", error);
    return jsonError("Failed to create saved view", 500);
  }
}
