import { NextResponse } from "next/server";
import { charterBodySchema, emptyToNull, parseOptionalDate } from "@/lib/pmbok";
import { jsonError, requireProject } from "@/lib/project-api";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ projectId: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { projectId } = await context.params;
    const project = await requireProject(projectId);
    if (!project) return jsonError("Project not found", 404);
    const charter = await prisma.projectCharter.findUnique({ where: { projectId } });
    return NextResponse.json({ project, charter });
  } catch (error) {
    console.error("get charter failed", error);
    return jsonError("Failed to load charter", 500);
  }
}

export async function PUT(request: Request, context: RouteContext) {
  try {
    const { projectId } = await context.params;
    const project = await requireProject(projectId);
    if (!project) return jsonError("Project not found", 404);

    const parsed = charterBodySchema.safeParse(await request.json());
    if (!parsed.success) {
      return jsonError("Invalid charter payload", 400, parsed.error.flatten());
    }

    const data = {
      purpose: emptyToNull(parsed.data.purpose),
      objectives: emptyToNull(parsed.data.objectives),
      successCriteria: emptyToNull(parsed.data.successCriteria),
      highLevelScope: emptyToNull(parsed.data.highLevelScope),
      assumptions: emptyToNull(parsed.data.assumptions),
      constraints: emptyToNull(parsed.data.constraints),
      sponsorName: emptyToNull(parsed.data.sponsorName),
      approvedAt: parseOptionalDate(parsed.data.approvedAt) ?? null,
    };

    const charter = await prisma.projectCharter.upsert({
      where: { projectId },
      create: { projectId, ...data },
      update: data,
    });
    return NextResponse.json(charter);
  } catch (error) {
    console.error("save charter failed", error);
    return jsonError("Failed to save charter", 500);
  }
}
