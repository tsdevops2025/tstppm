"use client";

import { useMemo, useRef, useState } from "react";
import type { ScheduleDependency, ScheduleEvent } from "@/lib/schedule/types";
import {
  EVENT_TYPE_META,
  addDaysUtc,
  daysBetween,
  formatDay,
  startOfDayUtc,
} from "@/lib/schedule/ui";

export type GanttZoom = "day" | "week" | "month" | "quarter";

type Props = {
  events: ScheduleEvent[];
  dependencies: ScheduleDependency[];
  holidays: { date: string; name: string }[];
  weekendDays: number[];
  zoom: GanttZoom;
  onSelect: (event: ScheduleEvent) => void;
  onMove: (
    event: ScheduleEvent,
    start: Date,
    end: Date,
    acknowledgeConflicts?: boolean,
  ) => Promise<boolean>;
};

const ROW_H = 36;
const LABEL_W = 280;

function colWidth(zoom: GanttZoom): number {
  switch (zoom) {
    case "day":
      return 28;
    case "week":
      return 18;
    case "month":
      return 10;
    case "quarter":
      return 6;
  }
}

function flattenVisible(
  events: ScheduleEvent[],
  collapsed: Set<string>,
): ScheduleEvent[] {
  const wbs = events.filter((e) => e.type === "wbs");
  const children = new Map<string | null, ScheduleEvent[]>();
  for (const e of wbs) {
    const list = children.get(e.parentId ?? null) ?? [];
    list.push(e);
    children.set(e.parentId ?? null, list);
  }
  for (const list of children.values()) {
    list.sort(
      (a, b) =>
        (a.depth ?? 0) - (b.depth ?? 0) ||
        (a.wbsCode ?? "").localeCompare(b.wbsCode ?? "") ||
        a.title.localeCompare(b.title),
    );
  }

  const out: ScheduleEvent[] = [];
  const walk = (parentId: string | null) => {
    for (const node of children.get(parentId) ?? []) {
      out.push(node);
      if (!collapsed.has(node.id)) walk(node.id);
    }
  };
  walk(null);

  const extras = events
    .filter((e) => e.type === "milestone" || e.type === "task")
    .sort((a, b) => (a.start ?? "").localeCompare(b.start ?? ""));
  return [...out, ...extras];
}

export function GanttBoard({
  events,
  dependencies,
  holidays,
  weekendDays,
  zoom,
  onSelect,
  onMove,
}: Props) {
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const dragRef = useRef<{
    id: string;
    mode: "move" | "resize-start" | "resize-end";
    originX: number;
    start: Date;
    end: Date;
  } | null>(null);
  const [draft, setDraft] = useState<Record<string, { start: Date; end: Date }>>({});

  const rows = useMemo(
    () => flattenVisible(events, collapsed),
    [events, collapsed],
  );

  const holidaySet = useMemo(
    () => new Set(holidays.map((h) => h.date)),
    [holidays],
  );

  const range = useMemo(() => {
    const dates: Date[] = [];
    for (const e of events) {
      if (e.start) dates.push(new Date(e.start));
      if (e.end) dates.push(new Date(e.end));
      if (e.baselineStart) dates.push(new Date(e.baselineStart));
      if (e.baselineEnd) dates.push(new Date(e.baselineEnd));
    }
    const today = startOfDayUtc(new Date());
    if (dates.length === 0) {
      return { start: addDaysUtc(today, -7), end: addDaysUtc(today, 60) };
    }
    let min = dates[0];
    let max = dates[0];
    for (const d of dates) {
      if (d < min) min = d;
      if (d > max) max = d;
    }
    // Keep Today line in view when the schedule window is nearby.
    if (today < min && daysBetween(today, min) <= 45) min = today;
    if (today > max && daysBetween(max, today) <= 45) max = today;
    if (today >= min && today <= max) {
      /* already in range */
    } else if (daysBetween(min, max) < 120) {
      // Stretch short plans so Today is visible when within ~4 months.
      if (today < min && daysBetween(today, max) <= 120) min = today;
      if (today > max && daysBetween(min, today) <= 120) max = today;
    }
    return {
      start: addDaysUtc(startOfDayUtc(min), -3),
      end: addDaysUtc(startOfDayUtc(max), 14),
    };
  }, [events]);

  const totalDays = Math.max(1, daysBetween(range.start, range.end) + 1);
  const cw = colWidth(zoom);
  const timelineW = totalDays * cw;
  const today = startOfDayUtc(new Date());
  const todayX = daysBetween(range.start, today) * cw;

  const xFor = (d: Date) => daysBetween(range.start, startOfDayUtc(d)) * cw;

  const headers = useMemo(() => {
    const items: { label: string; x: number; w: number }[] = [];
    let cursor = new Date(range.start.getTime());
    while (cursor <= range.end) {
      let label = "";
      let span = 1;
      if (zoom === "day") {
        label = String(cursor.getUTCDate());
        span = 1;
      } else if (zoom === "week") {
        if (cursor.getUTCDay() === 1 || cursor.getTime() === range.start.getTime()) {
          const weekStart =
            cursor.getUTCDay() === 1
              ? cursor
              : addDaysUtc(cursor, -((cursor.getUTCDay() + 6) % 7));
          const oneJan = new Date(Date.UTC(weekStart.getUTCFullYear(), 0, 1));
          const weekNo =
            Math.floor(daysBetween(oneJan, weekStart) / 7) + 1;
          label = `W${weekNo} ${weekStart.toLocaleString("en", { month: "short", timeZone: "UTC" })}`;
          span = Math.min(7, daysBetween(cursor, range.end) + 1);
        } else {
          cursor = addDaysUtc(cursor, 1);
          continue;
        }
      } else if (zoom === "month") {
        if (cursor.getUTCDate() === 1 || cursor.getTime() === range.start.getTime()) {
          label = cursor.toLocaleString("en", { month: "short", year: "2-digit", timeZone: "UTC" });
          const nextMonth = new Date(Date.UTC(cursor.getUTCFullYear(), cursor.getUTCMonth() + 1, 1));
          span = Math.max(1, daysBetween(cursor, nextMonth));
        } else {
          cursor = addDaysUtc(cursor, 1);
          continue;
        }
      } else {
        const q = Math.floor(cursor.getUTCMonth() / 3) + 1;
        if (
          (cursor.getUTCDate() === 1 && cursor.getUTCMonth() % 3 === 0) ||
          cursor.getTime() === range.start.getTime()
        ) {
          label = `Q${q} ${cursor.getUTCFullYear()}`;
          const nextQ = new Date(
            Date.UTC(cursor.getUTCFullYear(), Math.floor(cursor.getUTCMonth() / 3) * 3 + 3, 1),
          );
          span = Math.max(1, daysBetween(cursor, nextQ));
        } else {
          cursor = addDaysUtc(cursor, 1);
          continue;
        }
      }
      items.push({ label, x: xFor(cursor), w: span * cw });
      cursor = addDaysUtc(cursor, span);
    }
    return items;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [range.start, range.end, zoom, cw]);

  const onPointerMove = (clientX: number) => {
    const drag = dragRef.current;
    if (!drag) return;
    const deltaDays = Math.round((clientX - drag.originX) / cw);
    let start = drag.start;
    let end = drag.end;
    if (drag.mode === "move") {
      start = addDaysUtc(drag.start, deltaDays);
      end = addDaysUtc(drag.end, deltaDays);
    } else if (drag.mode === "resize-start") {
      start = addDaysUtc(drag.start, deltaDays);
      if (start > end) start = end;
    } else {
      end = addDaysUtc(drag.end, deltaDays);
      if (end < start) end = start;
    }
    setDraft((prev) => ({ ...prev, [drag.id]: { start, end } }));
  };

  const finishDrag = async () => {
    const drag = dragRef.current;
    if (!drag) return;
    const next = draft[drag.id];
    dragRef.current = null;
    if (!next) return;
    const event = events.find((e) => e.id === drag.id);
    if (!event) {
      setDraft((prev) => {
        const copy = { ...prev };
        delete copy[drag.id];
        return copy;
      });
      return;
    }
    const ok = await onMove(event, next.start, next.end, false);
    if (!ok) {
      // keep draft until user acknowledges via drawer/workspace
    } else {
      setDraft((prev) => {
        const copy = { ...prev };
        delete copy[drag.id];
        return copy;
      });
    }
  };

  return (
    <div
      className="overflow-auto rounded-lg border border-[var(--border)] bg-[var(--surface)]"
      onPointerMove={(e) => onPointerMove(e.clientX)}
      onPointerUp={() => void finishDrag()}
      onPointerLeave={() => {
        if (dragRef.current) void finishDrag();
      }}
    >
      <div className="flex min-w-full" style={{ minWidth: LABEL_W + timelineW }}>
        <div
          className="sticky left-0 z-20 border-r border-[var(--border)] bg-[var(--surface)]"
          style={{ width: LABEL_W }}
        >
          <div className="flex h-10 items-center border-b border-[var(--border)] px-3 text-xs font-medium uppercase tracking-wide text-[var(--muted)]">
            WBS / Task
          </div>
          {rows.map((row) => {
            const depth = row.depth ?? 0;
            const hasKids = row.hasChildren;
            return (
              <div
                key={row.key}
                className="flex h-9 items-center gap-1 border-b border-[var(--border)] px-2 text-sm"
                style={{ height: ROW_H }}
              >
                <span style={{ width: depth * 12 }} />
                {hasKids ? (
                  <button
                    type="button"
                    className="w-5 text-[var(--muted)]"
                    onClick={() =>
                      setCollapsed((prev) => {
                        const next = new Set(prev);
                        if (next.has(row.id)) next.delete(row.id);
                        else next.add(row.id);
                        return next;
                      })
                    }
                    aria-label={collapsed.has(row.id) ? "Expand" : "Collapse"}
                  >
                    {collapsed.has(row.id) ? "▸" : "▾"}
                  </button>
                ) : (
                  <span className="w-5" />
                )}
                <button
                  type="button"
                  className="min-w-0 flex-1 truncate text-left hover:text-[var(--brand)]"
                  onClick={() => onSelect(row)}
                  title={row.title}
                >
                  <span className="font-mono text-xs text-[var(--muted)]">
                    {row.wbsCode ?? EVENT_TYPE_META[row.type].icon}
                  </span>{" "}
                  {row.title}
                  {row.conflicts && row.conflicts.length > 0 ? (
                    <span className="ml-1 text-amber-700" title="Conflicts">
                      ⚠
                    </span>
                  ) : null}
                </button>
              </div>
            );
          })}
        </div>

        <div className="relative" style={{ width: timelineW }}>
          <div
            className="relative h-10 border-b border-[var(--border)] bg-[var(--surface-hover)]/40"
            style={{ width: timelineW }}
          >
            {headers.map((h, i) => (
              <div
                key={`${h.label}-${i}`}
                className="absolute top-0 flex h-10 items-end border-l border-[var(--border)] px-1 pb-1 text-[10px] text-[var(--muted)]"
                style={{ left: h.x, width: h.w }}
              >
                {h.label}
              </div>
            ))}
          </div>

          {/* weekend / holiday shading */}
          <div className="pointer-events-none absolute inset-0 top-10">
            {Array.from({ length: totalDays }).map((_, i) => {
              const day = addDaysUtc(range.start, i);
              const key = day.toISOString().slice(0, 10);
              const weekend = weekendDays.includes(day.getUTCDay());
              const holiday = holidaySet.has(key);
              if (!weekend && !holiday) return null;
              return (
                <div
                  key={key}
                  className={
                    holiday
                      ? "absolute top-0 h-full bg-rose-100/70"
                      : "absolute top-0 h-full bg-slate-100/80"
                  }
                  style={{ left: i * cw, width: cw }}
                  title={holiday ? holidays.find((h) => h.date === key)?.name : "Weekend"}
                />
              );
            })}
          </div>

          {/* today line */}
          {todayX >= 0 && todayX <= timelineW ? (
            <div
              className="pointer-events-none absolute top-10 z-10 w-0.5 bg-[var(--accent)]"
              style={{ left: todayX, height: rows.length * ROW_H }}
              title="Today"
            />
          ) : null}

          {/* dependency lines (simple FS elbows) */}
          <svg
            className="pointer-events-none absolute top-10 left-0 z-[5]"
            width={timelineW}
            height={rows.length * ROW_H}
          >
            {dependencies.map((dep) => {
              const predIdx = rows.findIndex((r) => r.id === dep.predecessorId);
              const succIdx = rows.findIndex((r) => r.id === dep.successorId);
              if (predIdx < 0 || succIdx < 0) return null;
              const pred = rows[predIdx];
              const succ = rows[succIdx];
              const predDraft = draft[pred.id];
              const succDraft = draft[succ.id];
              const predEnd = predDraft?.end ?? (pred.end ? new Date(pred.end) : pred.start ? new Date(pred.start) : null);
              const succStart = succDraft?.start ?? (succ.start ? new Date(succ.start) : null);
              if (!predEnd || !succStart) return null;
              const x1 = xFor(predEnd) + (pred.isMilestone ? 0 : Math.max(cw, 4));
              const y1 = predIdx * ROW_H + ROW_H / 2;
              const x2 = xFor(succStart);
              const y2 = succIdx * ROW_H + ROW_H / 2;
              const mid = (x1 + x2) / 2;
              const critical =
                pred.isCritical && succ.isCritical ? "var(--accent)" : "#8aa0b2";
              return (
                <path
                  key={dep.id}
                  d={`M ${x1} ${y1} C ${mid} ${y1}, ${mid} ${y2}, ${x2} ${y2}`}
                  stroke={critical}
                  strokeWidth={pred.isCritical && succ.isCritical ? 2 : 1.25}
                  fill="none"
                  opacity={0.85}
                />
              );
            })}
          </svg>

          {rows.map((row, idx) => {
            const d = draft[row.id];
            const start = d?.start ?? (row.start ? new Date(row.start) : null);
            const end = d?.end ?? (row.end ? new Date(row.end) : start);
            const top = idx * ROW_H;
            const color = row.isCritical
              ? "#b42318"
              : EVENT_TYPE_META[row.type].color;
            const baselineStart = row.baselineStart
              ? new Date(row.baselineStart)
              : null;
            const baselineEnd = row.baselineEnd
              ? new Date(row.baselineEnd)
              : baselineStart;

            return (
              <div
                key={row.key}
                className="relative border-b border-[var(--border)]"
                style={{ height: ROW_H }}
              >
                {baselineStart && baselineEnd ? (
                  <div
                    className="absolute top-2 h-5 rounded-sm border border-dashed border-slate-400/80 bg-slate-300/30"
                    style={{
                      left: xFor(baselineStart),
                      width: Math.max(
                        cw / 2,
                        (daysBetween(baselineStart, baselineEnd) + 1) * cw,
                      ),
                    }}
                    title={`Baseline ${formatDay(row.baselineStart)} → ${formatDay(row.baselineEnd)}`}
                  />
                ) : null}

                {start && end ? (
                  row.isMilestone ? (
                    <button
                      type="button"
                      className="absolute top-2 h-5 w-5 rotate-45 border border-white shadow-sm"
                      style={{
                        left: xFor(start) - 6,
                        background: color,
                      }}
                      title={row.title}
                      onClick={() => onSelect(row)}
                      onPointerDown={(e) => {
                        e.preventDefault();
                        (e.target as HTMLElement).setPointerCapture(e.pointerId);
                        dragRef.current = {
                          id: row.id,
                          mode: "move",
                          originX: e.clientX,
                          start,
                          end,
                        };
                      }}
                    />
                  ) : (
                    <div
                      className="absolute top-2 flex h-5 items-stretch overflow-hidden rounded-sm text-[10px] text-white shadow-sm"
                      style={{
                        left: xFor(start),
                        width: Math.max(
                          cw,
                          (daysBetween(start, end) + 1) * cw,
                        ),
                        background: row.isSummary ? `${color}99` : color,
                        outline:
                          row.conflicts && row.conflicts.length
                            ? "2px solid #d97706"
                            : undefined,
                      }}
                    >
                      <button
                        type="button"
                        className="w-1.5 cursor-ew-resize bg-black/20"
                        aria-label="Resize start"
                        onPointerDown={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          (e.target as HTMLElement).setPointerCapture(e.pointerId);
                          dragRef.current = {
                            id: row.id,
                            mode: "resize-start",
                            originX: e.clientX,
                            start,
                            end,
                          };
                        }}
                      />
                      <button
                        type="button"
                        className="min-w-0 flex-1 cursor-grab truncate px-1 text-left active:cursor-grabbing"
                        onClick={() => onSelect(row)}
                        onPointerDown={(e) => {
                          e.preventDefault();
                          (e.target as HTMLElement).setPointerCapture(e.pointerId);
                          dragRef.current = {
                            id: row.id,
                            mode: "move",
                            originX: e.clientX,
                            start,
                            end,
                          };
                        }}
                      >
                        {row.scheduleMode === "AUTO" ? "A · " : ""}
                        {row.percentComplete ? `${row.percentComplete}% ` : ""}
                        {row.title}
                      </button>
                      <button
                        type="button"
                        className="w-1.5 cursor-ew-resize bg-black/20"
                        aria-label="Resize end"
                        onPointerDown={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          (e.target as HTMLElement).setPointerCapture(e.pointerId);
                          dragRef.current = {
                            id: row.id,
                            mode: "resize-end",
                            originX: e.clientX,
                            start,
                            end,
                          };
                        }}
                      />
                    </div>
                  )
                ) : (
                  <button
                    type="button"
                    className="absolute left-2 top-2 text-[10px] text-[var(--muted)] underline"
                    onClick={() => onSelect(row)}
                  >
                    Unscheduled
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
