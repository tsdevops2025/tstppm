import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError } from "@/lib/project-api";
import { exportStubSchema } from "@/lib/dashboards/schemas";
import { computeAllMetrics } from "@/lib/dashboards/metrics";

type RouteContext = { params: Promise<{ id: string }> };

/** Export / email hooks — stub responses with payload previews (no real delivery). */
export async function POST(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const dashboard = await prisma.dashboard.findUnique({
      where: { id },
      include: { widgets: true },
    });
    if (!dashboard) return jsonError("Dashboard not found", 404);

    const parsed = exportStubSchema.safeParse(await request.json());
    if (!parsed.success) {
      return jsonError("Invalid export payload", 400, parsed.error.flatten());
    }

    const metrics = await computeAllMetrics({
      projectIds: dashboard.projectId ? [dashboard.projectId] : [],
      portfolioId: dashboard.portfolioId,
    });

    if (parsed.data.format === "CSV") {
      const lines = [
        "widgetType,title,groupKey",
        ...dashboard.widgets.map(
          (w) => `${w.widgetType},"${w.title.replaceAll('"', '""')}",${w.groupKey ?? ""}`,
        ),
      ];
      return new NextResponse(lines.join("\n"), {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="dashboard-${id}.csv"`,
          "X-Export-Stub": "true",
        },
      });
    }

    return NextResponse.json({
      stub: true,
      format: parsed.data.format,
      target: parsed.data.target ?? null,
      message:
        parsed.data.format === "EMAIL"
          ? "Email digest stub accepted — no message sent."
          : "PDF export stub accepted — no file rendered.",
      dashboard: { id: dashboard.id, name: dashboard.name, widgetCount: dashboard.widgets.length },
      metricsPreview: {
        generatedAt: metrics.generatedAt,
        projectCount: metrics.projects.length,
        rag: metrics.RAG_HEALTH.areas.map((a) => ({ key: a.key, status: a.status })),
      },
    });
  } catch (error) {
    console.error("export stub failed", error);
    return jsonError("Failed to export dashboard", 500);
  }
}
