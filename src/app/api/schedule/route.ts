import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { jsonError } from "@/lib/project-api";
import { filterScheduleEvents, loadScheduleBundle } from "@/lib/schedule/load";
import type { ScheduleEventType } from "@/lib/schedule/types";
import { SCHEDULE_EVENT_TYPES } from "@/lib/schedule/types";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const projectId = url.searchParams.get("projectId");
    const prisma = await getDb();
    const bundle = await loadScheduleBundle(prisma, {
      projectId: projectId || undefined,
    });

    const typesParam = url.searchParams.get("types");
    const types = typesParam
      ? (typesParam
          .split(",")
          .map((t) => t.trim())
          .filter((t): t is ScheduleEventType =>
            (SCHEDULE_EVENT_TYPES as readonly string[]).includes(t),
          ) as ScheduleEventType[])
      : undefined;

    const filtered = filterScheduleEvents(bundle.events, {
      projectIds: projectId ? [projectId] : undefined,
      types,
      person: url.searchParams.get("person"),
      teamId: url.searchParams.get("teamId"),
      pmbokArea: url.searchParams.get("pmbokArea"),
      showCriticalOnly: url.searchParams.get("critical") === "1",
      showConflictsOnly: url.searchParams.get("conflicts") === "1",
      query: url.searchParams.get("q") ?? undefined,
    });

    return NextResponse.json({
      ...bundle,
      events: filtered,
    });
  } catch (error) {
    console.error("load schedule failed", error);
    return jsonError("Failed to load schedule", 500);
  }
}
