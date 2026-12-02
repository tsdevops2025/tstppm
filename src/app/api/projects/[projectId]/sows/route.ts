import { NextResponse } from "next/server";
import { emptyToNull, parseOptionalDate, sowBodySchema } from "@/lib/pmbok";
import { jsonError, requireProject } from "@/lib/project-api";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ projectId: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { projectId } = await context.params;
    const project = await requireProject(projectId);
    if (!project) return jsonError("Project not found", 404);
    const sows = await prisma.statementOfWork.findMany({
      where: { projectId },
      include: { vendor: { select: { id: true, name: true } } },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ project, sows });
  } catch (error) {
    console.error("list sows failed", error);
    return jsonError("Failed to list SOWs", 500);
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const { projectId } = await context.params;
    const project = await requireProject(projectId);
    if (!project) return jsonError("Project not found", 404);

    const parsed = sowBodySchema.safeParse(await request.json());
    if (!parsed.success) {
      return jsonError("Invalid SOW payload", 400, parsed.error.flatten());
    }

    const vendorId = emptyToNull(parsed.data.vendorId);
    if (vendorId) {
      const vendor = await prisma.projectVendor.findFirst({
        where: { id: vendorId, projectId },
      });
      if (!vendor) return jsonError("Vendor not found", 400);
    }

    const sow = await prisma.statementOfWork.create({
      data: {
        projectId,
        vendorId,
        title: parsed.data.title,
        description: emptyToNull(parsed.data.description),
        status: parsed.data.status,
        startDate: parseOptionalDate(parsed.data.startDate) ?? null,
        endDate: parseOptionalDate(parsed.data.endDate) ?? null,
        value: parsed.data.value ?? null,
        currency: parsed.data.currency,
      },
      include: { vendor: { select: { id: true, name: true } } },
    });
    return NextResponse.json(sow, { status: 201 });
  } catch (error) {
    console.error("create sow failed", error);
    return jsonError("Failed to create SOW", 500);
  }
}
