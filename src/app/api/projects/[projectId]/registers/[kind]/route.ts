import { NextResponse } from "next/server";
import { jsonError, requireProject } from "@/lib/project-api";
import {
  createRegister,
  getRegisterSchema,
  isRegisterKind,
  listRegister,
} from "@/lib/registers";

type RouteContext = { params: Promise<{ projectId: string; kind: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { projectId, kind } = await context.params;
    if (!isRegisterKind(kind)) return jsonError("Unknown register", 404);
    const project = await requireProject(projectId);
    if (!project) return jsonError("Project not found", 404);
    const items = await listRegister(kind, projectId);
    return NextResponse.json({ project, items });
  } catch (error) {
    console.error("list register failed", error);
    return jsonError("Failed to list register", 500);
  }
}

export async function POST(request: Request, context: RouteContext) {
  try {
    const { projectId, kind } = await context.params;
    if (!isRegisterKind(kind)) return jsonError("Unknown register", 404);
    const project = await requireProject(projectId);
    if (!project) return jsonError("Project not found", 404);

    const schema = getRegisterSchema(kind);
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) {
      return jsonError("Invalid register payload", 400, parsed.error.flatten());
    }

    const item = await createRegister(
      kind,
      projectId,
      parsed.data as Record<string, unknown>,
    );
    return NextResponse.json(item, { status: 201 });
  } catch (error) {
    console.error("create register failed", error);
    return jsonError("Failed to create register entry", 500);
  }
}
