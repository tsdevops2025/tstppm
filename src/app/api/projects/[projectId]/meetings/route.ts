import { NextResponse } from "next/server";
import { emptyToNull, meetingBodySchema, parseOptionalDate } from "@/lib/pmbok";
import { jsonError, requireProject } from "@/lib/project-api";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ projectId: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { projectId } = await context.params;
    const project = await requireProject(projectId);
    if (!project) return jsonError("Project not found", 404);
    const meetings = await prisma.scheduleMeeting.findMany({
      where: { projectId },
      orderBy: { startAt: "asc" },
    });
    return NextResponse.json({ project, meetings });
  } catch (error) {
    console.error("list meetings failed", error);
    return jsonError("Failed to list meetings", 500);
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const { projectId } = await context.params;
    const project = await requireProject(projectId);
    if (!project) return jsonError("Project not found", 404);

    const parsed = meetingBodySchema.safeParse(await request.json());
    if (!parsed.success) {
      return jsonError("Invalid meeting payload", 400, parsed.error.flatten());
    }

    const startAt = parseOptionalDate(parsed.data.startAt);
    if (!startAt) return jsonError("startAt is required", 400);

    const meeting = await prisma.scheduleMeeting.create({
      data: {
        projectId,
        title: parsed.data.title,
        description: emptyToNull(parsed.data.description),
        startAt,
        endAt: parseOptionalDate(parsed.data.endAt) ?? null,
        location: emptyToNull(parsed.data.location),
        owner: emptyToNull(parsed.data.owner),
      },
    });
    return NextResponse.json(meeting, { status: 201 });
  } catch (error) {
    console.error("create meeting failed", error);
    return jsonError("Failed to create meeting", 500);
  }
}
