import { NextResponse } from "next/server";
import { jsonError } from "@/lib/project-api";
import { prisma } from "@/lib/prisma";

type RouteContext = { params: Promise<{ id: string }> };

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const existing = await prisma.savedScheduleView.findFirst({ where: { id } });
    if (!existing) return jsonError("Saved view not found", 404);
    await prisma.savedScheduleView.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("delete saved view failed", error);
    return jsonError("Failed to delete saved view", 500);
  }
}
