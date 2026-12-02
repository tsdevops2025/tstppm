import { NextResponse } from "next/server";
import { emptyToNull, productBodySchema } from "@/lib/stakeholders";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const products = await prisma.product.findMany({
      orderBy: { name: "asc" },
      include: {
        organisation: { select: { id: true, name: true } },
        _count: { select: { projects: true } },
      },
    });
    return NextResponse.json(products);
  } catch (error) {
    console.error("list products failed", error);
    return NextResponse.json({ error: "Failed to list products" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const json = await request.json();
    const parsed = productBodySchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid product payload", details: parsed.error.flatten() },
        { status: 400 },
      );
    }

    const organisationId = emptyToNull(parsed.data.organisationId);
    if (organisationId) {
      const org = await prisma.organisation.findUnique({ where: { id: organisationId } });
      if (!org) {
        return NextResponse.json({ error: "Organisation not found" }, { status: 400 });
      }
    }

    const product = await prisma.product.create({
      data: {
        name: parsed.data.name,
        description: emptyToNull(parsed.data.description),
        organisationId,
      },
      include: {
        organisation: { select: { id: true, name: true } },
      },
    });

    return NextResponse.json(product, { status: 201 });
  } catch (error) {
    console.error("create product failed", error);
    return NextResponse.json({ error: "Failed to create product" }, { status: 500 });
  }
}
