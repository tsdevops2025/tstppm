import type { PrismaClient } from "@/generated/prisma/client";
import { defaultHolidayWindow } from "@/lib/schedule/calendar-sl";
import { analyzeSchedule, applyWbsRollups } from "@/lib/schedule/engine";
import type {
  DependencyType,
  ScheduleBundle,
  ScheduleDependency,
  ScheduleEvent,
  ScheduleEventType,
  ScheduleModeValue,
} from "@/lib/schedule/types";

function asDepType(value: string | null | undefined): DependencyType {
  const v = (value ?? "FS").toUpperCase();
  if (v === "SS" || v === "FF" || v === "SF" || v === "FS") return v;
  return "FS";
}

function iso(d: Date | null | undefined): string | null {
  return d ? d.toISOString() : null;
}

type BaselineMilestoneSnap = {
  id?: string;
  name?: string;
  targetDate?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  dependsOn?: unknown;
};

function parseScheduleBaselineGhosts(
  snapshot: unknown,
): Map<string, { start: string | null; end: string | null }> {
  const map = new Map<string, { start: string | null; end: string | null }>();
  if (!snapshot || typeof snapshot !== "object") return map;
  const root = snapshot as { milestones?: BaselineMilestoneSnap[]; wbs?: BaselineMilestoneSnap[] };
  for (const m of root.milestones ?? []) {
    if (!m?.id) continue;
    const target = m.targetDate ?? null;
    map.set(m.id, {
      start: m.startDate ?? target,
      end: m.endDate ?? target,
    });
  }
  for (const w of root.wbs ?? []) {
    if (!w?.id) continue;
    map.set(w.id, {
      start: w.startDate ?? null,
      end: w.endDate ?? null,
    });
  }
  return map;
}

export async function loadScheduleBundle(
  prisma: PrismaClient,
  opts: { projectId?: string | null } = {},
): Promise<ScheduleBundle> {
  const projectWhere = opts.projectId ? { id: opts.projectId } : {};

  const projects = await prisma.project.findMany({
    where: projectWhere,
    select: { id: true, key: true, name: true },
    orderBy: { key: "asc" },
  });
  const projectIds = projects.map((p) => p.id);
  const projectMeta = new Map(projects.map((p) => [p.id, p]));

  if (projectIds.length === 0) {
    return {
      events: [],
      dependencies: [],
      conflicts: [],
      criticalPathIds: [],
      teams: [],
      people: [],
      holidays: defaultHolidayWindow(),
      weekendDays: [0, 6],
      savedViews: [],
      projects: [],
    };
  }

  const [
    wbsItems,
    milestones,
    meetings,
    risks,
    issueLogs,
    sows,
    issues,
    teams,
    baselines,
    savedViews,
  ] = await Promise.all([
    prisma.wbsItem.findMany({
      where: { projectId: { in: projectIds } },
      include: {
        dependsOn: true,
        team: { select: { id: true, name: true } },
      },
      orderBy: [{ sortOrder: "asc" }, { code: "asc" }],
    }),
    prisma.milestone.findMany({
      where: { projectId: { in: projectIds } },
      include: { dependsOn: true },
      orderBy: { targetDate: "asc" },
    }),
    prisma.scheduleMeeting.findMany({
      where: { projectId: { in: projectIds } },
      orderBy: { startAt: "asc" },
    }),
    prisma.riskRegisterEntry.findMany({
      where: { projectId: { in: projectIds } },
      orderBy: { dueDate: "asc" },
    }),
    prisma.issueLogEntry.findMany({
      where: { projectId: { in: projectIds } },
      orderBy: { dueDate: "asc" },
    }),
    prisma.statementOfWork.findMany({
      where: { projectId: { in: projectIds } },
      orderBy: { startDate: "asc" },
    }),
    prisma.issue.findMany({
      where: { projectId: { in: projectIds } },
      orderBy: { number: "asc" },
    }),
    prisma.team.findMany({
      where: { projectId: { in: projectIds } },
      select: { id: true, name: true, projectId: true },
      orderBy: { name: "asc" },
    }),
    prisma.projectBaseline.findMany({
      where: {
        projectId: { in: projectIds },
        kind: "SCHEDULE",
        locked: true,
      },
      orderBy: { lockedAt: "desc" },
    }),
    prisma.savedScheduleView.findMany({
      where: opts.projectId
        ? { OR: [{ projectId: opts.projectId }, { projectId: null }] }
        : {},
      orderBy: { name: "asc" },
    }),
  ]);

  const baselineByProject = new Map<string, Map<string, { start: string | null; end: string | null }>>();
  for (const b of baselines) {
    if (baselineByProject.has(b.projectId)) continue;
    baselineByProject.set(b.projectId, parseScheduleBaselineGhosts(b.snapshot));
  }

  const events: ScheduleEvent[] = [];
  const dependencies: ScheduleDependency[] = [];
  const people = new Set<string>();

  for (const item of wbsItems) {
    const meta = projectMeta.get(item.projectId)!;
    const ghost = baselineByProject.get(item.projectId)?.get(item.id);
    if (item.assigneeName) people.add(item.assigneeName);
    if (item.responsibleRole) people.add(item.responsibleRole);
    events.push({
      id: item.id,
      key: `wbs:${item.id}`,
      projectId: item.projectId,
      projectKey: meta.key,
      projectName: meta.name,
      type: "wbs",
      title: item.name,
      code: item.code,
      description: item.description,
      start: iso(item.startDate),
      end: iso(item.endDate),
      allDay: true,
      isMilestone: false,
      scheduleMode: item.scheduleMode as ScheduleModeValue,
      percentComplete: item.percentComplete,
      parentId: item.parentId,
      wbsCode: item.code,
      dictionaryDef: item.dictionaryDef,
      acceptanceCriteria: item.acceptanceCriteria,
      responsibleRole: item.responsibleRole,
      assigneeName: item.assigneeName,
      teamId: item.teamId,
      teamName: item.team?.name ?? null,
      pmbokArea: "scope",
      status: null,
      baselineStart: ghost?.start ?? null,
      baselineEnd: ghost?.end ?? null,
    });
    for (const dep of item.dependsOn) {
      dependencies.push({
        id: dep.id,
        predecessorId: dep.dependsOnId,
        successorId: dep.wbsItemId,
        type: asDepType(dep.type),
        lagDays: dep.lagDays,
        graph: "wbs",
      });
    }
  }

  for (const m of milestones) {
    const meta = projectMeta.get(m.projectId)!;
    const ghost = baselineByProject.get(m.projectId)?.get(m.id);
    events.push({
      id: m.id,
      key: `milestone:${m.id}`,
      projectId: m.projectId,
      projectKey: meta.key,
      projectName: meta.name,
      type: "milestone",
      title: m.name,
      description: m.description,
      start: iso(m.targetDate),
      end: iso(m.targetDate),
      allDay: true,
      isMilestone: true,
      scheduleMode: "MANUAL",
      pmbokArea: "schedule",
      status: m.status,
      baselineStart: ghost?.start ?? null,
      baselineEnd: ghost?.end ?? null,
    });
    for (const dep of m.dependsOn) {
      dependencies.push({
        id: dep.id,
        predecessorId: dep.dependsOnId,
        successorId: dep.milestoneId,
        type: asDepType(dep.type),
        lagDays: dep.lagDays,
        graph: "milestone",
      });
    }
  }

  for (const meeting of meetings) {
    const meta = projectMeta.get(meeting.projectId)!;
    if (meeting.owner) people.add(meeting.owner);
    events.push({
      id: meeting.id,
      key: `meeting:${meeting.id}`,
      projectId: meeting.projectId,
      projectKey: meta.key,
      projectName: meta.name,
      type: "meeting",
      title: meeting.title,
      description: meeting.description,
      start: iso(meeting.startAt),
      end: iso(meeting.endAt ?? meeting.startAt),
      allDay: false,
      isMilestone: false,
      assigneeName: meeting.owner,
      pmbokArea: "communications",
      status: null,
    });
  }

  for (const risk of risks) {
    const meta = projectMeta.get(risk.projectId)!;
    if (risk.owner) people.add(risk.owner);
    events.push({
      id: risk.id,
      key: `risk:${risk.id}`,
      projectId: risk.projectId,
      projectKey: meta.key,
      projectName: meta.name,
      type: "risk",
      title: risk.title,
      description: risk.description,
      start: iso(risk.dueDate),
      end: iso(risk.dueDate),
      allDay: true,
      isMilestone: true,
      assigneeName: risk.owner,
      pmbokArea: "risks",
      status: risk.status,
    });
  }

  for (const log of issueLogs) {
    const meta = projectMeta.get(log.projectId)!;
    if (log.owner) people.add(log.owner);
    events.push({
      id: log.id,
      key: `issue_log:${log.id}`,
      projectId: log.projectId,
      projectKey: meta.key,
      projectName: meta.name,
      type: "issue_log",
      title: log.title,
      description: log.description,
      start: iso(log.dueDate),
      end: iso(log.dueDate),
      allDay: true,
      isMilestone: true,
      assigneeName: log.owner,
      pmbokArea: "risks",
      status: log.status,
    });
  }

  for (const sow of sows) {
    const meta = projectMeta.get(sow.projectId)!;
    events.push({
      id: sow.id,
      key: `procurement:${sow.id}`,
      projectId: sow.projectId,
      projectKey: meta.key,
      projectName: meta.name,
      type: "procurement",
      title: sow.title,
      description: sow.description,
      start: iso(sow.startDate),
      end: iso(sow.endDate ?? sow.startDate),
      allDay: true,
      isMilestone: false,
      pmbokArea: "procurement",
      status: sow.status,
    });
  }

  for (const issue of issues) {
    const meta = projectMeta.get(issue.projectId)!;
    events.push({
      id: issue.id,
      key: `task:${issue.id}`,
      projectId: issue.projectId,
      projectKey: meta.key,
      projectName: meta.name,
      type: "task",
      title: `${meta.key}-${issue.number} ${issue.title}`,
      description: issue.description,
      start: iso(issue.startDate),
      end: iso(issue.dueDate ?? issue.startDate),
      allDay: true,
      isMilestone: false,
      parentId: issue.wbsItemId,
      pmbokArea: "scope",
      status: issue.status,
    });
  }

  const rolled = applyWbsRollups(events);
  const holidays = defaultHolidayWindow();
  const analyzed = analyzeSchedule(rolled, dependencies, holidays);

  return {
    events: analyzed.events,
    dependencies,
    conflicts: analyzed.conflicts,
    criticalPathIds: analyzed.criticalPathIds,
    teams,
    people: [...people].sort((a, b) => a.localeCompare(b)),
    holidays,
    weekendDays: [0, 6],
    savedViews: savedViews.map((v) => ({
      id: v.id,
      name: v.name,
      lens: v.lens,
      projectId: v.projectId,
      filters: v.filters,
    })),
    projects,
  };
}

export function filterScheduleEvents(
  events: ScheduleEvent[],
  filters: {
    projectIds?: string[];
    types?: ScheduleEventType[];
    person?: string | null;
    teamId?: string | null;
    pmbokArea?: string | null;
    showCriticalOnly?: boolean;
    showConflictsOnly?: boolean;
    query?: string;
  },
): ScheduleEvent[] {
  const q = filters.query?.trim().toLowerCase();
  return events.filter((e) => {
    if (filters.projectIds?.length && !filters.projectIds.includes(e.projectId)) {
      return false;
    }
    if (filters.types?.length && !filters.types.includes(e.type)) return false;
    if (filters.person) {
      const p = filters.person.toLowerCase();
      const hay = `${e.assigneeName ?? ""} ${e.responsibleRole ?? ""}`.toLowerCase();
      if (!hay.includes(p)) return false;
    }
    if (filters.teamId && e.teamId !== filters.teamId) return false;
    if (filters.pmbokArea && e.pmbokArea !== filters.pmbokArea) return false;
    if (filters.showCriticalOnly && !e.isCritical) return false;
    if (filters.showConflictsOnly && !(e.conflicts && e.conflicts.length > 0)) {
      return false;
    }
    if (q) {
      const hay = `${e.title} ${e.code ?? ""} ${e.projectKey} ${e.description ?? ""}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}
