import { NextResponse } from "next/server";
import { emptyToNull, parseOptionalDate, poBodySchema } from "@/lib/pmbok";
import { jsonError, requireProject } from "@/lib/project-api";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ projectId: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { projectId } = await context.params;
    const project = await requireProject(projectId);
    if (!project) return jsonError("Project not found", 404);
    const orders = await prisma.purchaseOrderStub.findMany({
      where: { projectId },
      include: { vendor: { select: { id: true, name: true } } },
      orderBy: { createdAt: "desc" },
    });
    return NextResponse.json({ project, orders });
  } catch (error) {
    console.error("list POs failed", error);
    return jsonError("Failed to list purchase orders", 500);
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const { projectId } = await context.params;
    const project = await requireProject(projectId);
    if (!project) return jsonError("Project not found", 404);

    const parsed = poBodySchema.safeParse(await request.json());
    if (!parsed.success) {
      return jsonError("Invalid PO payload", 400, parsed.error.flatten());
    }

    const vendorId = emptyToNull(parsed.data.vendorId);
    if (vendorId) {
      const vendor = await prisma.projectVendor.findFirst({
        where: { id: vendorId, projectId },
      });
      if (!vendor) return jsonError("Vendor not found", 400);
    }

    const order = await prisma.purchaseOrderStub.create({
      data: {
        projectId,
        vendorId,
        poNumber: emptyToNull(parsed.data.poNumber),
        description: emptyToNull(parsed.data.description),
        amount: parsed.data.amount ?? null,
        currency: parsed.data.currency,
        status: parsed.data.status,
        deliveredAt: parseOptionalDate(parsed.data.deliveredAt) ?? null,
        notes: emptyToNull(parsed.data.notes),
      },
      include: { vendor: { select: { id: true, name: true } } },
    });
    return NextResponse.json(order, { status: 201 });
  } catch (error) {
    console.error("create PO failed", error);
    return jsonError("Failed to create purchase order", 500);
  }
}
