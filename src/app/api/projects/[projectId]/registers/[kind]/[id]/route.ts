import { NextResponse } from "next/server";
import { jsonError, requireProject } from "@/lib/project-api";
import { deleteRegister, isRegisterKind } from "@/lib/registers";

type RouteContext = {
  params: Promise<{ projectId: string; kind: string; id: string }>;
};

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { projectId, kind, id } = await context.params;
    if (!isRegisterKind(kind)) return jsonError("Unknown register", 404);
    const project = await requireProject(projectId);
    if (!project) return jsonError("Project not found", 404);

    const result = await deleteRegister(kind, projectId, id);
    if (!result) return jsonError("Entry not found", 404);
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("delete register failed", error);
    return jsonError("Failed to delete register entry", 500);
  }
}
