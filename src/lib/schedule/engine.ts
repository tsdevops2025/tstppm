import {
  addWorkingDays,
  toDateKey,
  type Holiday,
} from "@/lib/schedule/calendar-sl";
import type {
  DependencyType,
  ScheduleConflict,
  ScheduleDependency,
  ScheduleEvent,
} from "@/lib/schedule/types";

function asDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function toIsoDate(d: Date): string {
  return d.toISOString();
}

function earliestConstraint(
  predStart: Date,
  predEnd: Date,
  type: DependencyType,
  lagDays: number,
  holidaySet: Set<string>,
): { startMin?: Date; endMin?: Date } {
  const lagFrom = (anchor: Date) => addWorkingDays(anchor, lagDays, holidaySet);
  switch (type) {
    case "FS":
      return { startMin: lagFrom(predEnd) };
    case "SS":
      return { startMin: lagFrom(predStart) };
    case "FF":
      return { endMin: lagFrom(predEnd) };
    case "SF":
      return { endMin: lagFrom(predStart) };
    default:
      return { startMin: lagFrom(predEnd) };
  }
}

function durationMs(start: Date, end: Date): number {
  return Math.max(end.getTime() - start.getTime(), 24 * 60 * 60 * 1000);
}

/** Detect cycles in successor←predecessor adjacency. */
export function findCircularDependencyIds(
  deps: ScheduleDependency[],
): string[] {
  const adj = new Map<string, string[]>();
  for (const d of deps) {
    const list = adj.get(d.predecessorId) ?? [];
    list.push(d.successorId);
    adj.set(d.predecessorId, list);
  }
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const cyclic = new Set<string>();

  const dfs = (node: string) => {
    if (visiting.has(node)) {
      cyclic.add(node);
      return;
    }
    if (visited.has(node)) return;
    visiting.add(node);
    for (const next of adj.get(node) ?? []) dfs(next);
    visiting.delete(node);
    visited.add(node);
  };

  for (const id of adj.keys()) dfs(id);
  return [...cyclic];
}

/**
 * Forward-pass auto-schedule suggestions + conflict flags.
 * MANUAL bars that violate dependency windows get AUTO_MANUAL_MISMATCH / DEP_VIOLATION.
 */
export function analyzeSchedule(
  events: ScheduleEvent[],
  deps: ScheduleDependency[],
  holidays: Holiday[],
): {
  events: ScheduleEvent[];
  conflicts: ScheduleConflict[];
  criticalPathIds: string[];
} {
  const holidaySet = new Set(holidays.map((h) => h.date));
  const byId = new Map(events.map((e) => [e.id, { ...e }]));
  const conflicts: ScheduleConflict[] = [];
  const circular = new Set(findCircularDependencyIds(deps));

  for (const id of circular) {
    conflicts.push({
      code: "CIRCULAR_DEP",
      severity: "error",
      message: "Circular dependency detected — auto-schedule skipped for this node.",
      eventId: id,
    });
  }

  const incoming = new Map<string, ScheduleDependency[]>();
  for (const d of deps) {
    const list = incoming.get(d.successorId) ?? [];
    list.push(d);
    incoming.set(d.successorId, list);
  }

  // Topological order (best-effort; cycles already flagged)
  const indeg = new Map<string, number>();
  for (const e of byId.keys()) indeg.set(e, 0);
  for (const d of deps) {
    if (circular.has(d.predecessorId) || circular.has(d.successorId)) continue;
    indeg.set(d.successorId, (indeg.get(d.successorId) ?? 0) + 1);
  }
  const queue = [...indeg.entries()].filter(([, n]) => n === 0).map(([id]) => id);
  const order: string[] = [];
  while (queue.length) {
    const id = queue.shift()!;
    order.push(id);
    for (const d of deps) {
      if (d.predecessorId !== id) continue;
      const next = indeg.get(d.successorId);
      if (next == null) continue;
      indeg.set(d.successorId, next - 1);
      if (next - 1 === 0) queue.push(d.successorId);
    }
  }
  for (const id of byId.keys()) {
    if (!order.includes(id)) order.push(id);
  }

  const suggestedStart = new Map<string, Date>();
  const suggestedEnd = new Map<string, Date>();

  for (const id of order) {
    const event = byId.get(id);
    if (!event) continue;
    const start = asDate(event.start);
    const end = asDate(event.end) ?? start;
    const links = incoming.get(id) ?? [];

    let startMin: Date | null = null;
    let endMin: Date | null = null;

    for (const link of links) {
      if (circular.has(link.predecessorId) || circular.has(link.successorId)) {
        continue;
      }
      const pred = byId.get(link.predecessorId);
      if (!pred) continue;
      const predStart =
        suggestedStart.get(pred.id) ?? asDate(pred.start) ?? asDate(pred.suggestedStart ?? null);
      const predEnd =
        suggestedEnd.get(pred.id) ?? asDate(pred.end) ?? asDate(pred.suggestedEnd ?? null) ?? predStart;
      if (!predStart || !predEnd) continue;

      const constraint = earliestConstraint(
        predStart,
        predEnd,
        link.type,
        link.lagDays,
        holidaySet,
      );
      if (constraint.startMin) {
        if (!startMin || constraint.startMin.getTime() > startMin.getTime()) {
          startMin = constraint.startMin;
        }
      }
      if (constraint.endMin) {
        if (!endMin || constraint.endMin.getTime() > endMin.getTime()) {
          endMin = constraint.endMin;
        }
      }
    }

    let nextStart = start;
    let nextEnd = end;

    if (event.scheduleMode === "AUTO" || !start) {
      if (startMin) {
        nextStart = startMin;
        const dur = start && end ? durationMs(start, end) : 24 * 60 * 60 * 1000;
        nextEnd = new Date(nextStart.getTime() + dur);
      }
      if (endMin && (!nextEnd || nextEnd < endMin)) {
        nextEnd = endMin;
        if (!nextStart) {
          nextStart = addWorkingDays(endMin, -1, holidaySet);
        }
      }
    } else {
      // MANUAL: keep dates but flag conflicts
      if (startMin && start && start < startMin) {
        conflicts.push({
          code: "DEP_VIOLATION",
          severity: "warning",
          message: `Starts before dependency window (${toDateKey(startMin)}).`,
          eventId: id,
          relatedIds: links.map((l) => l.predecessorId),
        });
        conflicts.push({
          code: "AUTO_MANUAL_MISMATCH",
          severity: "warning",
          message:
            "Manual dates conflict with dependency-driven auto-schedule suggestion.",
          eventId: id,
        });
      }
      if (endMin && end && end < endMin) {
        conflicts.push({
          code: "DEP_VIOLATION",
          severity: "warning",
          message: `Ends before dependency finish window (${toDateKey(endMin)}).`,
          eventId: id,
          relatedIds: links.map((l) => l.predecessorId),
        });
      }
    }

    if (startMin) suggestedStart.set(id, nextStart ?? startMin);
    if (nextEnd) suggestedEnd.set(id, nextEnd);
    else if (nextStart) suggestedEnd.set(id, nextStart);

    event.suggestedStart = suggestedStart.get(id)?.toISOString() ?? null;
    event.suggestedEnd = suggestedEnd.get(id)?.toISOString() ?? null;

    if (event.scheduleMode === "AUTO" && event.suggestedStart && event.suggestedEnd) {
      // Surface suggestion as current for AUTO when dates were empty or drifted
      if (!event.start || event.start !== event.suggestedStart) {
        // Keep stored dates; UI shows suggestion + conflict if mismatched
        if (event.start && event.start !== event.suggestedStart) {
          conflicts.push({
            code: "AUTO_MANUAL_MISMATCH",
            severity: "warning",
            message: "Stored dates differ from auto-schedule result — apply suggestion to sync.",
            eventId: id,
          });
        }
      }
    }

    if (event.baselineStart && event.start) {
      const base = asDate(event.baselineStart);
      const cur = asDate(event.start);
      if (base && cur && cur > base) {
        conflicts.push({
          code: "BASELINE_SLIP",
          severity: "warning",
          message: "Start slipped after schedule baseline.",
          eventId: id,
        });
      }
    }

    if (!event.isMilestone && !event.start && !event.end && !event.isSummary) {
      // unscheduled — not a hard conflict
    }

    byId.set(id, event);
  }

  const criticalPathIds = computeCriticalPath(
    [...byId.values()],
    deps.filter((d) => !circular.has(d.predecessorId) && !circular.has(d.successorId)),
  );
  const criticalSet = new Set(criticalPathIds);

  const withMeta = [...byId.values()].map((e) => {
    const own = conflicts.filter((c) => c.eventId === e.id);
    return {
      ...e,
      isCritical: criticalSet.has(e.id),
      conflicts: own,
    };
  });

  return { events: withMeta, conflicts, criticalPathIds };
}

/** Longest-path critical path on dated bars (simplified CPM). */
export function computeCriticalPath(
  events: ScheduleEvent[],
  deps: ScheduleDependency[],
): string[] {
  const dated = events.filter(
    (e) =>
      (e.type === "wbs" || e.type === "milestone" || e.type === "task") &&
      asDate(e.start) &&
      (asDate(e.end) || e.isMilestone) &&
      !e.isSummary,
  );
  if (dated.length === 0) return [];

  const byId = new Map(dated.map((e) => [e.id, e]));
  const ids = new Set(byId.keys());
  const relevant = deps.filter(
    (d) => ids.has(d.predecessorId) && ids.has(d.successorId),
  );

  const successors = new Map<string, string[]>();
  const predecessors = new Map<string, string[]>();
  for (const d of relevant) {
    successors.set(d.predecessorId, [...(successors.get(d.predecessorId) ?? []), d.successorId]);
    predecessors.set(d.successorId, [...(predecessors.get(d.successorId) ?? []), d.predecessorId]);
  }

  const duration = (id: string) => {
    const e = byId.get(id)!;
    const s = asDate(e.start)!;
    const en = asDate(e.end) ?? s;
    return Math.max(1, Math.round((en.getTime() - s.getTime()) / (24 * 60 * 60 * 1000)));
  };

  const earlyStart = new Map<string, number>();
  const earlyFinish = new Map<string, number>();
  const roots = [...ids].filter((id) => !(predecessors.get(id)?.length));
  const queue = [...roots];
  for (const id of roots) {
    earlyStart.set(id, 0);
    earlyFinish.set(id, duration(id));
  }

  const indeg = new Map<string, number>();
  for (const id of ids) indeg.set(id, predecessors.get(id)?.length ?? 0);
  while (queue.length) {
    const id = queue.shift()!;
    const ef = earlyFinish.get(id) ?? duration(id);
    for (const succ of successors.get(id) ?? []) {
      const es = Math.max(earlyStart.get(succ) ?? 0, ef);
      earlyStart.set(succ, es);
      earlyFinish.set(succ, es + duration(succ));
      indeg.set(succ, (indeg.get(succ) ?? 1) - 1);
      if ((indeg.get(succ) ?? 0) <= 0) queue.push(succ);
    }
  }

  let projectEnd = 0;
  for (const ef of earlyFinish.values()) projectEnd = Math.max(projectEnd, ef);

  const lateFinish = new Map<string, number>();
  const lateStart = new Map<string, number>();
  const sinks = [...ids].filter((id) => !(successors.get(id)?.length));
  for (const id of sinks) {
    lateFinish.set(id, projectEnd);
    lateStart.set(id, projectEnd - duration(id));
  }

  const outdeg = new Map<string, number>();
  for (const id of ids) outdeg.set(id, successors.get(id)?.length ?? 0);
  const back = [...sinks];
  while (back.length) {
    const id = back.shift()!;
    const ls = lateStart.get(id) ?? projectEnd;
    for (const pred of predecessors.get(id) ?? []) {
      const lf = Math.min(lateFinish.get(pred) ?? projectEnd, ls);
      lateFinish.set(pred, lf);
      lateStart.set(pred, lf - duration(pred));
      outdeg.set(pred, (outdeg.get(pred) ?? 1) - 1);
      if ((outdeg.get(pred) ?? 0) <= 0) back.push(pred);
    }
  }

  const critical: string[] = [];
  for (const id of ids) {
    const es = earlyStart.get(id) ?? 0;
    const ls = lateStart.get(id) ?? 0;
    if (Math.abs(ls - es) < 0.001) critical.push(id);
  }

  // Prefer a contiguous path ending at project end when possible
  if (critical.length === 0) {
    let latest: string | null = null;
    let latestEf = -1;
    for (const [id, ef] of earlyFinish) {
      if (ef > latestEf) {
        latestEf = ef;
        latest = id;
      }
    }
    if (latest) {
      const path: string[] = [latest];
      let guard = 0;
      let cursor = latest;
      while (guard++ < ids.size) {
        const preds: string[] = predecessors.get(cursor) ?? [];
        if (preds.length === 0) break;
        const es = earlyStart.get(cursor) ?? 0;
        let nextPred: string | null = null;
        for (const p of preds) {
          if (Math.abs((earlyFinish.get(p) ?? 0) - es) < 0.001) {
            nextPred = p;
            break;
          }
        }
        cursor = nextPred ?? preds[0]!;
        path.unshift(cursor);
      }
      return path;
    }
  }

  return critical;
}

export function applyWbsRollups(events: ScheduleEvent[]): ScheduleEvent[] {
  const byId = new Map(events.map((e) => [e.id, { ...e }]));
  const childrenOf = new Map<string, string[]>();
  for (const e of byId.values()) {
    if (!e.parentId) continue;
    childrenOf.set(e.parentId, [...(childrenOf.get(e.parentId) ?? []), e.id]);
  }

  const depthOf = (id: string, seen = new Set<string>()): number => {
    const node = byId.get(id);
    if (!node?.parentId || seen.has(id)) return 0;
    seen.add(id);
    return 1 + depthOf(node.parentId, seen);
  };

  for (const e of byId.values()) {
    const kids = childrenOf.get(e.id) ?? [];
    e.hasChildren = kids.length > 0;
    e.isSummary = e.type === "wbs" && kids.length > 0;
    e.depth = depthOf(e.id);
  }

  // Bottom-up date roll-up for summary WBS
  const visit = (id: string): { start: Date | null; end: Date | null } => {
    const node = byId.get(id);
    if (!node) return { start: null, end: null };
    const kids = childrenOf.get(id) ?? [];
    if (kids.length === 0) {
      return { start: asDate(node.start), end: asDate(node.end) ?? asDate(node.start) };
    }
    let minStart: Date | null = null;
    let maxEnd: Date | null = null;
    for (const kid of kids) {
      const r = visit(kid);
      if (r.start && (!minStart || r.start < minStart)) minStart = r.start;
      if (r.end && (!maxEnd || r.end > maxEnd)) maxEnd = r.end;
    }
    if (node.type === "wbs" && (minStart || maxEnd)) {
      node.start = minStart ? toIsoDate(minStart) : node.start;
      node.end = maxEnd ? toIsoDate(maxEnd) : node.end;
      node.isSummary = true;
      byId.set(id, node);
    }
    return {
      start: minStart ?? asDate(node.start),
      end: maxEnd ?? asDate(node.end) ?? asDate(node.start),
    };
  };

  for (const e of byId.values()) {
    if (!e.parentId) visit(e.id);
  }

  return [...byId.values()];
}

export { asDate, toIsoDate };
