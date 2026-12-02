import { NextResponse } from "next/server";
import { jsonError } from "@/lib/project-api";
import { ensureRoleTemplates, dashboardInclude } from "@/lib/dashboards/service";
import { prisma } from "@/lib/prisma";

/** Explicit seed endpoint for role templates (also runs lazily on list/create). */
export async function POST() {
  try {
    const created = await ensureRoleTemplates();
    const templates = await prisma.dashboard.findMany({
      where: { isTemplate: true },
      include: dashboardInclude,
      orderBy: { roleTemplate: "asc" },
    });
    return NextResponse.json({ createdIds: created, templates });
  } catch (error) {
    console.error("seed dashboards failed", error);
    return jsonError("Failed to seed dashboard templates", 500);
  }
}
