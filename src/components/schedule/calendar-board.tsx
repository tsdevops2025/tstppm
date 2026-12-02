"use client";

import { useMemo, useState } from "react";
import type { ScheduleEvent } from "@/lib/schedule/types";
import {
  EVENT_TYPE_META,
  addDaysUtc,
  formatDay,
  startOfDayUtc,
  toInputDate,
} from "@/lib/schedule/ui";

export type CalendarMode = "month" | "week" | "day";

type Props = {
  events: ScheduleEvent[];
  holidays: { date: string; name: string }[];
  weekendDays: number[];
  mode: CalendarMode;
  onSelect: (event: ScheduleEvent) => void;
  onDropDate: (
    event: ScheduleEvent,
    date: Date,
    acknowledgeConflicts?: boolean,
  ) => Promise<boolean>;
};

function monthMatrix(anchor: Date): Date[] {
  const first = new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth(), 1));
  const startOffset = first.getUTCDay(); // Sun-start grid
  const start = addDaysUtc(first, -startOffset);
  return Array.from({ length: 42 }, (_, i) => addDaysUtc(start, i));
}

function weekDays(anchor: Date): Date[] {
  const day = startOfDayUtc(anchor);
  const start = addDaysUtc(day, -day.getUTCDay());
  return Array.from({ length: 7 }, (_, i) => addDaysUtc(start, i));
}

function dateKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function eventOnDay(event: ScheduleEvent, day: Date): boolean {
  if (!event.start) return false;
  const s = startOfDayUtc(new Date(event.start));
  const e = startOfDayUtc(new Date(event.end ?? event.start));
  const d = startOfDayUtc(day);
  return d >= s && d <= e;
}

export function CalendarBoard({
  events,
  holidays,
  weekendDays,
  mode,
  onSelect,
  onDropDate,
}: Props) {
  const [anchor, setAnchor] = useState(() => {
    const today = startOfDayUtc(new Date());
    const dated = events
      .map((e) => (e.start ? startOfDayUtc(new Date(e.start)) : null))
      .filter((d): d is Date => Boolean(d))
      .sort((a, b) => a.getTime() - b.getTime());
    if (dated.length === 0) return today;
    const inRange = dated.some(
      (d) =>
        d.getUTCFullYear() === today.getUTCFullYear() &&
        d.getUTCMonth() === today.getUTCMonth(),
    );
    return inRange ? today : dated[0]!;
  });
  const [dragKey, setDragKey] = useState<string | null>(null);

  const holidayMap = useMemo(
    () => new Map(holidays.map((h) => [h.date, h.name])),
    [holidays],
  );

  const scheduled = events.filter((e) => e.start);
  const backlog = events.filter((e) => !e.start);

  const days =
    mode === "month"
      ? monthMatrix(anchor)
      : mode === "week"
        ? weekDays(anchor)
        : [startOfDayUtc(anchor)];

  const title =
    mode === "day"
      ? formatDay(anchor.toISOString())
      : mode === "week"
        ? `${formatDay(days[0].toISOString())} – ${formatDay(days[6].toISOString())}`
        : anchor.toLocaleString("en-LK", {
            month: "long",
            year: "numeric",
            timeZone: "UTC",
          });

  const shift = (dir: number) => {
    if (mode === "month") {
      setAnchor(
        new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth() + dir, 1)),
      );
    } else if (mode === "week") {
      setAnchor(addDaysUtc(anchor, dir * 7));
    } else {
      setAnchor(addDaysUtc(anchor, dir));
    }
  };

  const loadByPerson = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of scheduled) {
      const name = e.assigneeName || e.responsibleRole;
      if (!name || !eventOnDay(e, anchor)) continue;
      map.set(name, (map.get(name) ?? 0) + 1);
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  }, [scheduled, anchor]);

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_240px]">
      <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] px-3 py-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="rounded-md border border-[var(--border)] px-2 py-1 text-sm"
              onClick={() => shift(-1)}
            >
              Prev
            </button>
            <button
              type="button"
              className="rounded-md border border-[var(--border)] px-2 py-1 text-sm"
              onClick={() => setAnchor(startOfDayUtc(new Date()))}
            >
              Today
            </button>
            <button
              type="button"
              className="rounded-md border border-[var(--border)] px-2 py-1 text-sm"
              onClick={() => shift(1)}
            >
              Next
            </button>
            <h3 className="ml-2 text-sm font-semibold">{title}</h3>
          </div>
          <p className="text-xs text-[var(--muted)]">
            Asia/Colombo · weekends & Sri Lanka holidays shaded
          </p>
        </div>

        {mode === "month" ? (
          <div className="grid grid-cols-7">
            {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
              <div
                key={d}
                className="border-b border-[var(--border)] px-2 py-1 text-xs font-medium text-[var(--muted)]"
              >
                {d}
              </div>
            ))}
            {days.map((day) => {
              const key = dateKey(day);
              const inMonth = day.getUTCMonth() === anchor.getUTCMonth();
              const weekend = weekendDays.includes(day.getUTCDay());
              const holiday = holidayMap.get(key);
              const dayEvents = scheduled.filter((e) => eventOnDay(e, day));
              return (
                <div
                  key={key}
                  className={`min-h-24 border-b border-r border-[var(--border)] p-1 ${
                    holiday
                      ? "bg-rose-50"
                      : weekend
                        ? "bg-slate-50"
                        : "bg-white"
                  } ${inMonth ? "" : "opacity-45"}`}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={async (e) => {
                    e.preventDefault();
                    const id = e.dataTransfer.getData("text/schedule-key") || dragKey;
                    const event = events.find((x) => x.key === id);
                    if (!event) return;
                    await onDropDate(event, day, false);
                    setDragKey(null);
                  }}
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium">{day.getUTCDate()}</span>
                    {holiday ? (
                      <span className="truncate text-rose-700" title={holiday}>
                        {holiday}
                      </span>
                    ) : null}
                  </div>
                  <ul className="mt-1 space-y-0.5">
                    {dayEvents.slice(0, 4).map((ev) => (
                      <li key={ev.key}>
                        <button
                          type="button"
                          draggable
                          onDragStart={(e) => {
                            setDragKey(ev.key);
                            e.dataTransfer.setData("text/schedule-key", ev.key);
                          }}
                          onClick={() => onSelect(ev)}
                          className="flex w-full items-center gap-1 truncate rounded px-1 text-left text-[11px] text-white"
                          style={{ background: EVENT_TYPE_META[ev.type].color }}
                          title={ev.title}
                        >
                          <span>{EVENT_TYPE_META[ev.type].icon}</span>
                          <span className="truncate">{ev.title}</span>
                          {ev.conflicts?.length ? <span>⚠</span> : null}
                        </button>
                      </li>
                    ))}
                    {dayEvents.length > 4 ? (
                      <li className="text-[10px] text-[var(--muted)]">
                        +{dayEvents.length - 4} more
                      </li>
                    ) : null}
                  </ul>
                </div>
              );
            })}
          </div>
        ) : (
          <div className={`grid ${mode === "week" ? "grid-cols-7" : "grid-cols-1"}`}>
            {days.map((day) => {
              const key = dateKey(day);
              const weekend = weekendDays.includes(day.getUTCDay());
              const holiday = holidayMap.get(key);
              const dayEvents = scheduled.filter((e) => eventOnDay(e, day));
              return (
                <div
                  key={key}
                  className={`min-h-64 border-r border-[var(--border)] p-2 ${
                    holiday ? "bg-rose-50" : weekend ? "bg-slate-50" : "bg-white"
                  }`}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={async (e) => {
                    e.preventDefault();
                    const id = e.dataTransfer.getData("text/schedule-key") || dragKey;
                    const event = events.find((x) => x.key === id);
                    if (!event) return;
                    await onDropDate(event, day, false);
                    setDragKey(null);
                  }}
                >
                  <div className="mb-2 text-xs font-medium">
                    {day.toLocaleDateString("en-LK", {
                      weekday: "short",
                      month: "short",
                      day: "numeric",
                      timeZone: "UTC",
                    })}
                    {holiday ? (
                      <span className="ml-1 text-rose-700">· {holiday}</span>
                    ) : null}
                  </div>
                  <ul className="space-y-1">
                    {dayEvents.map((ev) => (
                      <li key={ev.key}>
                        <button
                          type="button"
                          draggable
                          onDragStart={(e) => {
                            setDragKey(ev.key);
                            e.dataTransfer.setData("text/schedule-key", ev.key);
                          }}
                          onClick={() => onSelect(ev)}
                          className="w-full rounded-md px-2 py-1 text-left text-xs text-white"
                          style={{ background: EVENT_TYPE_META[ev.type].color }}
                        >
                          {EVENT_TYPE_META[ev.type].icon} {ev.title}
                          {ev.conflicts?.length ? " ⚠" : ""}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <aside className="space-y-4">
        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3">
          <h3 className="text-sm font-semibold">Unscheduled / backlog</h3>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Drag onto a day to schedule (dependency warnings surface on drop).
          </p>
          <ul className="mt-3 max-h-72 space-y-1 overflow-y-auto">
            {backlog.length === 0 ? (
              <li className="text-xs text-[var(--muted)]">Nothing in the tray.</li>
            ) : (
              backlog.map((ev) => (
                <li key={ev.key}>
                  <button
                    type="button"
                    draggable
                    onDragStart={(e) => {
                      setDragKey(ev.key);
                      e.dataTransfer.setData("text/schedule-key", ev.key);
                    }}
                    onClick={() => onSelect(ev)}
                    className="w-full rounded-md border border-[var(--border)] px-2 py-1.5 text-left text-xs hover:bg-[var(--surface-hover)]"
                  >
                    <span style={{ color: EVENT_TYPE_META[ev.type].color }}>
                      {EVENT_TYPE_META[ev.type].icon}
                    </span>{" "}
                    {ev.title}
                  </button>
                </li>
              ))
            )}
          </ul>
        </div>

        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3">
          <h3 className="text-sm font-semibold">Load cues</h3>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Items touching {toInputDate(anchor.toISOString())} (Asia/Colombo calendar day).
          </p>
          <ul className="mt-2 space-y-1 text-xs">
            {loadByPerson.length === 0 ? (
              <li className="text-[var(--muted)]">No named assignments on focus day.</li>
            ) : (
              loadByPerson.map(([name, count]) => (
                <li key={name} className="flex justify-between gap-2">
                  <span>{name}</span>
                  <span
                    className={
                      count >= 4
                        ? "font-semibold text-rose-700"
                        : count >= 2
                          ? "text-amber-700"
                          : "text-[var(--muted)]"
                    }
                  >
                    {count}
                  </span>
                </li>
              ))
            )}
          </ul>
        </div>
      </aside>
    </div>
  );
}
