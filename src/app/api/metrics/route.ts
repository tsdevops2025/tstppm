import { NextResponse } from "next/server";
import { jsonError } from "@/lib/project-api";
import { computeAllMetrics } from "@/lib/dashboards/metrics";

/** Portfolio / cross-project metrics without a dashboard id. */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get("projectId");
    const portfolioId = searchParams.get("portfolioId");
    const metrics = await computeAllMetrics({
      projectIds: projectId ? [projectId] : [],
      portfolioId,
    });
    return NextResponse.json({ metrics });
  } catch (error) {
    console.error("metrics failed", error);
    return jsonError("Failed to compute metrics", 500);
  }
}
