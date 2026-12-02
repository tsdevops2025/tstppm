import { NextResponse } from "next/server";
import { jsonError, requireProject } from "@/lib/project-api";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ projectId: string; id: string }> };

/** Promote an issue/blocker log entry into a linked risk (or attach existing). */
export async function POST(request: Request, context: RouteContext) {
  try {
    const { projectId, id } = await context.params;
    const project = await requireProject(projectId);
    if (!project) return jsonError("Project not found", 404);

    const issue = await prisma.issueLogEntry.findFirst({
      where: { id, projectId },
    });
    if (!issue) return jsonError("Issue log entry not found", 404);

    const body = (await request.json().catch(() => ({}))) as {
      riskId?: string;
    };

    let riskId = body.riskId ?? null;
    if (riskId) {
      const risk = await prisma.riskRegisterEntry.findFirst({
        where: { id: riskId, projectId },
      });
      if (!risk) return jsonError("Risk not found", 400);
    } else {
      const risk = await prisma.riskRegisterEntry.create({
        data: {
          projectId,
          title: `Risk from issue: ${issue.title}`,
          description: issue.description,
          probability: issue.severity,
          impact: issue.severity,
          status: "OPEN",
          owner: issue.owner,
        },
      });
      riskId = risk.id;
    }

    const updated = await prisma.issueLogEntry.update({
      where: { id },
      data: { riskId },
      include: { risk: true },
    });
    return NextResponse.json(updated);
  } catch (error) {
    console.error("promote issue failed", error);
    return jsonError("Failed to promote issue to risk", 500);
  }
}
