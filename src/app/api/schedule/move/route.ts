import { NextResponse } from "next/server";
import {
  emptyToNull,
  parseOptionalDate,
  scheduleMoveSchema,
} from "@/lib/pmbok";
import { jsonError } from "@/lib/project-api";
import { prisma } from "@/lib/prisma";
import { defaultHolidayWindow } from "@/lib/schedule/calendar-sl";
import { analyzeSchedule } from "@/lib/schedule/engine";
import { loadScheduleBundle } from "@/lib/schedule/load";

function parseKey(key: string): { type: string; id: string } | null {
  const idx = key.indexOf(":");
  if (idx <= 0) return null;
  return { type: key.slice(0, idx), id: key.slice(idx + 1) };
}

export async function PATCH(request: Request) {
  try {
    const parsed = scheduleMoveSchema.safeParse(await request.json());
    if (!parsed.success) {
      return jsonError("Invalid schedule move payload", 400, parsed.error.flatten());
    }

    const parts = parseKey(parsed.data.key);
    if (!parts) return jsonError("Invalid event key", 400);

    const start = parseOptionalDate(parsed.data.start) ?? null;
    const end =
      parsed.data.end === undefined
        ? start
        : (parseOptionalDate(parsed.data.end) ?? null);

    // Pre-check dependency conflicts against proposed dates
    let projectId: string | null = null;
    if (parts.type === "wbs") {
      const item = await prisma.wbsItem.findFirst({ where: { id: parts.id } });
      if (!item) return jsonError("WBS item not found", 404);
      projectId = item.projectId;
    } else if (parts.type === "milestone") {
      const m = await prisma.milestone.findFirst({ where: { id: parts.id } });
      if (!m) return jsonError("Milestone not found", 404);
      projectId = m.projectId;
    } else if (parts.type === "meeting") {
      const m = await prisma.scheduleMeeting.findFirst({ where: { id: parts.id } });
      if (!m) return jsonError("Meeting not found", 404);
      projectId = m.projectId;
    } else if (parts.type === "risk") {
      const r = await prisma.riskRegisterEntry.findFirst({ where: { id: parts.id } });
      if (!r) return jsonError("Risk not found", 404);
      projectId = r.projectId;
    } else if (parts.type === "issue_log") {
      const log = await prisma.issueLogEntry.findFirst({ where: { id: parts.id } });
      if (!log) return jsonError("Issue log not found", 404);
      projectId = log.projectId;
    } else if (parts.type === "procurement") {
      const sow = await prisma.statementOfWork.findFirst({ where: { id: parts.id } });
      if (!sow) return jsonError("SOW not found", 404);
      projectId = sow.projectId;
    } else if (parts.type === "task") {
      const issue = await prisma.issue.findFirst({ where: { id: parts.id } });
      if (!issue) return jsonError("Issue not found", 404);
      projectId = issue.projectId;
    } else {
      return jsonError("Unsupported event type", 400);
    }

    const bundle = await loadScheduleBundle(prisma, { projectId });
    const preview = bundle.events.map((e) =>
      e.key === parsed.data.key
        ? {
            ...e,
            start: start?.toISOString() ?? null,
            end: end?.toISOString() ?? null,
            scheduleMode: parsed.data.scheduleMode ?? e.scheduleMode,
          }
        : e,
    );
    const analyzed = analyzeSchedule(
      preview,
      bundle.dependencies,
      defaultHolidayWindow(),
    );
    const eventConflicts = analyzed.conflicts.filter(
      (c) => c.eventId === parts.id && (c.code === "DEP_VIOLATION" || c.code === "AUTO_MANUAL_MISMATCH"),
    );

    if (eventConflicts.length > 0 && !parsed.data.acknowledgeConflicts) {
      return NextResponse.json(
        {
          ok: false,
          blocked: true,
          message: "Dependency / schedule conflicts detected. Acknowledge to apply.",
          conflicts: eventConflicts,
        },
        { status: 409 },
      );
    }

    let updated: unknown = null;

    switch (parts.type) {
      case "wbs": {
        updated = await prisma.wbsItem.update({
          where: { id: parts.id },
          data: {
            startDate: start,
            endDate: end,
            scheduleMode: parsed.data.scheduleMode,
            percentComplete: parsed.data.percentComplete,
            assigneeName:
              parsed.data.assigneeName === undefined
                ? undefined
                : emptyToNull(parsed.data.assigneeName),
            teamId:
              parsed.data.teamId === undefined
                ? undefined
                : emptyToNull(parsed.data.teamId),
            name: parsed.data.title,
            description:
              parsed.data.description === undefined
                ? undefined
                : emptyToNull(parsed.data.description),
            dictionaryDef:
              parsed.data.dictionaryDef === undefined
                ? undefined
                : emptyToNull(parsed.data.dictionaryDef),
            acceptanceCriteria:
              parsed.data.acceptanceCriteria === undefined
                ? undefined
                : emptyToNull(parsed.data.acceptanceCriteria),
            responsibleRole:
              parsed.data.responsibleRole === undefined
                ? undefined
                : emptyToNull(parsed.data.responsibleRole),
          },
        });
        break;
      }
      case "milestone": {
        updated = await prisma.milestone.update({
          where: { id: parts.id },
          data: {
            targetDate: start,
            name: parsed.data.title,
            description:
              parsed.data.description === undefined
                ? undefined
                : emptyToNull(parsed.data.description),
            status:
              parsed.data.status === undefined
                ? undefined
                : emptyToNull(parsed.data.status) ?? undefined,
          },
        });
        break;
      }
      case "meeting": {
        updated = await prisma.scheduleMeeting.update({
          where: { id: parts.id },
          data: {
            startAt: start ?? undefined,
            endAt: end,
            title: parsed.data.title,
            description:
              parsed.data.description === undefined
                ? undefined
                : emptyToNull(parsed.data.description),
            owner:
              parsed.data.assigneeName === undefined
                ? undefined
                : emptyToNull(parsed.data.assigneeName),
          },
        });
        break;
      }
      case "risk": {
        updated = await prisma.riskRegisterEntry.update({
          where: { id: parts.id },
          data: {
            dueDate: start,
            title: parsed.data.title,
            owner:
              parsed.data.assigneeName === undefined
                ? undefined
                : emptyToNull(parsed.data.assigneeName),
          },
        });
        break;
      }
      case "issue_log": {
        updated = await prisma.issueLogEntry.update({
          where: { id: parts.id },
          data: {
            dueDate: start,
            title: parsed.data.title,
            owner:
              parsed.data.assigneeName === undefined
                ? undefined
                : emptyToNull(parsed.data.assigneeName),
          },
        });
        break;
      }
      case "procurement": {
        updated = await prisma.statementOfWork.update({
          where: { id: parts.id },
          data: {
            startDate: start,
            endDate: end,
            title: parsed.data.title,
          },
        });
        break;
      }
      case "task": {
        updated = await prisma.issue.update({
          where: { id: parts.id },
          data: {
            startDate: start,
            dueDate: end,
          },
        });
        break;
      }
      default:
        return jsonError("Unsupported event type", 400);
    }

    const refreshed = await loadScheduleBundle(prisma, { projectId });
    return NextResponse.json({
      ok: true,
      updated,
      conflicts: eventConflicts,
      bundle: refreshed,
    });
  } catch (error) {
    console.error("schedule move failed", error);
    return jsonError("Failed to update schedule dates", 500);
  }
}
