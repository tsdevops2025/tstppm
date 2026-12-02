import { NextResponse } from "next/server";
import { emptyToNull, productBodySchema } from "@/lib/stakeholders";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const product = await prisma.product.findUnique({
      where: { id },
      include: {
        organisation: { select: { id: true, name: true } },
        _count: { select: { projects: true } },
      },
    });
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    return NextResponse.json(product);
  } catch (error) {
    console.error("get product failed", error);
    return NextResponse.json({ error: "Failed to load product" }, { status: 500 });
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const json = await request.json();
    const parsed = productBodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid product payload", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const existing = await prisma.product.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    const organisationId = emptyToNull(parsed.data.organisationId);
    if (organisationId) {
      const org = await prisma.organisation.findUnique({ where: { id: organisationId } });
      if (!org) {
        return NextResponse.json({ error: "Organisation not found" }, { status: 400 });
      }
    }

    const product = await prisma.product.update({
      where: { id },
      data: {
        name: parsed.data.name,
        description: emptyToNull(parsed.data.description),
        organisationId,
      },
      include: {
        organisation: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json(product);
  } catch (error) {
    console.error("update product failed", error);
    return NextResponse.json({ error: "Failed to update product" }, { status: 500 });
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const existing = await prisma.product.findUnique({
      where: { id },
      include: { _count: { select: { projects: true } } },
    });
    if (!existing) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    if (existing._count.projects > 0) {
      return NextResponse.json(
        { error: "Cannot delete a product that is linked to projects" },
        { status: 409 },
      );
    }

    await prisma.product.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("delete product failed", error);
    return NextResponse.json({ error: "Failed to delete product" }, { status: 500 });
  }
}
