import { NextResponse } from "next/server";
import { jsonError } from "@/lib/project-api";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

type RouteContext = { params: Promise<{ projectId: string; id: string }> };

const itemToggleSchema = z.object({
  itemId: z.string().min(1),
  done: z.boolean(),
});

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { projectId, id } = await context.params;
    const checklist = await prisma.dodChecklist.findFirst({
      where: { id, projectId },
    });
    if (!checklist) return jsonError("Checklist not found", 404);

    const parsed = itemToggleSchema.safeParse(await request.json());
    if (!parsed.success) {
      return jsonError("Invalid payload", 400, parsed.error.flatten());
    }

    const item = await prisma.dodChecklistItem.findFirst({
      where: { id: parsed.data.itemId, checklistId: id },
    });
    if (!item) return jsonError("Checklist item not found", 404);

    await prisma.dodChecklistItem.update({
      where: { id: parsed.data.itemId },
      data: { done: parsed.data.done },
    });

    const updated = await prisma.dodChecklist.findUnique({
      where: { id },
      include: { items: { orderBy: { sortOrder: "asc" } } },
    });
    return NextResponse.json(updated);
  } catch (error) {
    console.error("update dod failed", error);
    return jsonError("Failed to update DoD checklist", 500);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { projectId, id } = await context.params;
    const result = await prisma.dodChecklist.deleteMany({ where: { id, projectId } });
    if (result.count === 0) return jsonError("Checklist not found", 404);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("delete dod failed", error);
    return jsonError("Failed to delete DoD checklist", 500);
  }
}
