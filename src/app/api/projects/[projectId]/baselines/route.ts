import { NextResponse } from "next/server";
import { baselineBodySchema, emptyToNull } from "@/lib/pmbok";
import { jsonError, requireProject } from "@/lib/project-api";
import { prisma } from "@/lib/prisma";
import { buildWbsTree } from "@/lib/wbs";

type RouteContext = { params: Promise<{ projectId: string }> };

async function snapshotForKind(projectId: string, kind: "SCOPE" | "SCHEDULE" | "COST") {
  if (kind === "SCOPE") {
    const items = await prisma.wbsItem.findMany({ where: { projectId } });
    return { wbs: buildWbsTree(items), count: items.length };
  }
  if (kind === "SCHEDULE") {
    const [milestones, wbs] = await Promise.all([
      prisma.milestone.findMany({
        where: { projectId },
        include: { dependsOn: true },
      }),
      prisma.wbsItem.findMany({
        where: { projectId },
        include: { dependsOn: true },
      }),
    ]);
    return {
      milestones,
      wbs: wbs.map((item) => ({
        id: item.id,
        code: item.code,
        name: item.name,
        startDate: item.startDate,
        endDate: item.endDate,
        scheduleMode: item.scheduleMode,
        dependsOn: item.dependsOn,
      })),
      count: milestones.length + wbs.length,
    };
  }
  const budgetLines = await prisma.budgetLine.findMany({ where: { projectId } });
  return {
    budgetLines: budgetLines.map((line) => ({
      ...line,
      amount: line.amount.toString(),
    })),
    count: budgetLines.length,
  };
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { projectId } = await context.params;
    const project = await requireProject(projectId);
    if (!project) return jsonError("Project not found", 404);
    const baselines = await prisma.projectBaseline.findMany({
      where: { projectId },
      orderBy: [{ kind: "asc" }, { createdAt: "desc" }],
    });
    return NextResponse.json({ project, baselines });
  } catch (error) {
    console.error("list baselines failed", error);
    return jsonError("Failed to list baselines", 500);
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const { projectId } = await context.params;
    const project = await requireProject(projectId);
    if (!project) return jsonError("Project not found", 404);

    const parsed = baselineBodySchema.safeParse(await request.json());
    if (!parsed.success) {
      return jsonError("Invalid baseline payload", 400, parsed.error.flatten());
    }

    const snapshot = await snapshotForKind(projectId, parsed.data.kind);
    const baseline = await prisma.projectBaseline.create({
      data: {
        projectId,
        kind: parsed.data.kind,
        name: parsed.data.name,
        notes: emptyToNull(parsed.data.notes),
        snapshot,
        locked: parsed.data.lock,
        lockedAt: parsed.data.lock ? new Date() : null,
      },
    });
    return NextResponse.json(baseline, { status: 201 });
  } catch (error) {
    console.error("create baseline failed", error);
    return jsonError("Failed to create baseline", 500);
  }
}
