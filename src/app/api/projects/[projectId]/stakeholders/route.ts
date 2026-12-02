import { NextResponse } from "next/server";
import {
  emptyToNull,
  projectStakeholderBodySchema,
} from "@/lib/stakeholders";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ projectId: string }> };

const linkInclude = {
  stakeholder: {
    include: {
      organisation: { select: { id: true, name: true } },
    },
  },
} as const;

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { projectId } = await context.params;
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { id: true, key: true, name: true },
    });
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const links = await prisma.projectStakeholder.findMany({
      where: { projectId },
      orderBy: [{ role: "asc" }, { createdAt: "asc" }],
      include: linkInclude,
    });

    return NextResponse.json({ project, links });
  } catch (error) {
    console.error("list project stakeholders failed", error);
    return NextResponse.json(
      { error: "Failed to list project stakeholders" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const { projectId } = await context.params;
    const json = await request.json();
    const parsed = projectStakeholderBodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid project stakeholder payload", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const project = await prisma.project.findUnique({ where: { id: projectId } });
    if (!project) {
      return NextResponse.json({ error: "Project not found" }, { status: 404 });
    }

    const stakeholder = await prisma.stakeholder.findUnique({
      where: { id: parsed.data.stakeholderId },
    });
    if (!stakeholder) {
      return NextResponse.json({ error: "Stakeholder not found" }, { status: 400 });
    }

    const existing = await prisma.projectStakeholder.findUnique({
      where: {
        projectId_stakeholderId: {
          projectId,
          stakeholderId: parsed.data.stakeholderId,
        },
      },
    });
    if (existing) {
      return NextResponse.json(
        { error: "Stakeholder is already linked to this project" },
        { status: 409 },
      );
    }

    const link = await prisma.projectStakeholder.create({
      data: {
        projectId,
        stakeholderId: parsed.data.stakeholderId,
        role: parsed.data.role,
        notes: emptyToNull(parsed.data.notes),
        power: parsed.data.power,
        interest: parsed.data.interest,
        currentEngagement: parsed.data.currentEngagement,
        desiredEngagement: parsed.data.desiredEngagement,
        strategy: emptyToNull(parsed.data.strategy),
      },
      include: linkInclude,
    });

    return NextResponse.json(link, { status: 201 });
  } catch (error) {
    console.error("link project stakeholder failed", error);
    return NextResponse.json(
      { error: "Failed to link stakeholder to project" },
      { status: 500 },
    );
  }
}
