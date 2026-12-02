"use client";

import { useCallback, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CalendarBoard, type CalendarMode } from "@/components/schedule/calendar-board";
import { GanttBoard, type GanttZoom } from "@/components/schedule/gantt-board";
import { ScheduleDrawer } from "@/components/schedule/schedule-drawer";
import type {
  ScheduleBundle,
  ScheduleConflict,
  ScheduleDependency,
  ScheduleEvent,
  ScheduleEventType,
} from "@/lib/schedule/types";
import { SCHEDULE_EVENT_TYPES } from "@/lib/schedule/types";
import { EVENT_TYPE_META, addDaysUtc } from "@/lib/schedule/ui";
import { PMBOK_AREAS } from "@/lib/pmbok";

type Lens = "gantt" | "calendar";

type Props = {
  initial: ScheduleBundle;
  projectId?: string | null;
  defaultLens?: Lens;
  title?: string;
  description?: string;
};

export function ScheduleWorkspace({
  initial,
  projectId,
  defaultLens = "gantt",
  title = "Schedule",
  description = "Shared WBS / milestone schedule — Gantt and calendar lenses stay in sync.",
}: Props) {
  const router = useRouter();
  const [bundle, setBundle] = useState(initial);
  const [lens, setLens] = useState<Lens>(defaultLens);
  const [zoom, setZoom] = useState<GanttZoom>("week");
  const [calMode, setCalMode] = useState<CalendarMode>("month");
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [pendingConflicts, setPendingConflicts] = useState<{
    payload: Record<string, unknown>;
    conflicts: ScheduleConflict[];
  } | null>(null);
  const [filters, setFilters] = useState({
    types: [...SCHEDULE_EVENT_TYPES] as ScheduleEventType[],
    person: "",
    teamId: "",
    pmbokArea: "",
    showCriticalOnly: false,
    showConflictsOnly: false,
    query: "",
    projectId: projectId ?? "",
  });
  const [viewName, setViewName] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const refresh = useCallback(async () => {
    const params = new URLSearchParams();
    if (projectId) params.set("projectId", projectId);
    const res = await fetch(`/api/schedule?${params.toString()}`);
    if (!res.ok) throw new Error("Failed to refresh schedule");
    const data = (await res.json()) as ScheduleBundle;
    setBundle(data);
    return data;
  }, [projectId]);

  const events = useMemo(() => {
    return bundle.events.filter((e) => {
      if (filters.projectId && e.projectId !== filters.projectId) return false;
      if (!filters.types.includes(e.type)) return false;
      if (filters.person) {
        const hay = `${e.assigneeName ?? ""} ${e.responsibleRole ?? ""}`.toLowerCase();
        if (!hay.includes(filters.person.toLowerCase())) return false;
      }
      if (filters.teamId && e.teamId !== filters.teamId) return false;
      if (filters.pmbokArea && e.pmbokArea !== filters.pmbokArea) return false;
      if (filters.showCriticalOnly && !e.isCritical) return false;
      if (filters.showConflictsOnly && !(e.conflicts && e.conflicts.length)) return false;
      if (filters.query) {
        const q = filters.query.toLowerCase();
        const hay = `${e.title} ${e.code ?? ""} ${e.projectKey}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [bundle.events, filters]);

  const selected = events.find((e) => e.key === selectedKey) ??
    bundle.events.find((e) => e.key === selectedKey) ??
    null;

  const ganttDeps = useMemo(
    () =>
      bundle.dependencies.filter(
        (d) =>
          events.some((e) => e.id === d.predecessorId) &&
          events.some((e) => e.id === d.successorId),
      ),
    [bundle.dependencies, events],
  );

  const applyMove = async (
    payload: Record<string, unknown>,
    acknowledgeConflicts = false,
  ): Promise<{ ok: boolean; conflicts?: ScheduleConflict[] }> => {
    const res = await fetch("/api/schedule/move", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, acknowledgeConflicts }),
    });
    const data = await res.json();
    if (res.status === 409 && data.blocked) {
      setPendingConflicts({
        payload: { ...payload, acknowledgeConflicts: true },
        conflicts: data.conflicts ?? [],
      });
      return { ok: false, conflicts: data.conflicts };
    }
    if (!res.ok) {
      setMessage(data.error ?? "Update failed");
      return { ok: false };
    }
    if (data.bundle) setBundle(data.bundle as ScheduleBundle);
    else await refresh();
    setPendingConflicts(null);
    setMessage(
      data.conflicts?.length
        ? `Saved with ${data.conflicts.length} warning(s).`
        : "Schedule updated.",
    );
    startTransition(() => router.refresh());
    return { ok: true };
  };

  const onMoveDates = async (
    event: ScheduleEvent,
    start: Date,
    end: Date,
    acknowledgeConflicts = false,
  ) => {
    const result = await applyMove(
      {
        key: event.key,
        start: start.toISOString(),
        end: end.toISOString(),
      },
      acknowledgeConflicts,
    );
    return result.ok;
  };

  const onDropDate = async (
    event: ScheduleEvent,
    date: Date,
    acknowledgeConflicts = false,
  ) => {
    const start = date;
    let end = date;
    if (event.start && event.end) {
      const dur = Math.max(
        0,
        Math.round(
          (new Date(event.end).getTime() - new Date(event.start).getTime()) /
            (24 * 60 * 60 * 1000),
        ),
      );
      end = addDaysUtc(start, dur);
    }
    return onMoveDates(event, start, end, acknowledgeConflicts);
  };

  const onAddDependency = async (payload: {
    successorKey: string;
    dependsOnId: string;
    type: string;
    lagDays: number;
  }) => {
    const [type, id] = [
      payload.successorKey.slice(0, payload.successorKey.indexOf(":")),
      payload.successorKey.slice(payload.successorKey.indexOf(":") + 1),
    ];
    const event = bundle.events.find((e) => e.key === payload.successorKey);
    if (!event) return;
    const url =
      type === "wbs"
        ? `/api/projects/${event.projectId}/wbs/${id}/dependencies`
        : `/api/projects/${event.projectId}/milestones/${id}/dependencies`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        dependsOnId: payload.dependsOnId,
        type: payload.type,
        lagDays: payload.lagDays,
      }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setMessage(data.error ?? "Failed to add dependency");
      return;
    }
    await refresh();
    startTransition(() => router.refresh());
  };

  const onRemoveDependency = async (dep: ScheduleDependency) => {
    const succ = bundle.events.find((e) => e.id === dep.successorId);
    if (!succ) return;
    const url =
      dep.graph === "wbs"
        ? `/api/projects/${succ.projectId}/wbs/${succ.id}/dependencies?depId=${dep.id}`
        : `/api/projects/${succ.projectId}/milestones/${succ.id}/dependencies?depId=${dep.id}`;
    await fetch(url, { method: "DELETE" });
    await refresh();
    startTransition(() => router.refresh());
  };

  const saveView = async () => {
    if (!viewName.trim()) return;
    const res = await fetch("/api/schedule/views", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: viewName.trim(),
        lens: "both",
        projectId: projectId ?? null,
        filters: { ...filters, zoom, calMode, lens },
      }),
    });
    if (!res.ok) {
      setMessage("Could not save view");
      return;
    }
    setViewName("");
    await refresh();
    setMessage("View saved.");
  };

  const applySavedView = (filtersJson: unknown) => {
    if (!filtersJson || typeof filtersJson !== "object") return;
    const f = filtersJson as Record<string, unknown>;
    setFilters((prev) => ({
      ...prev,
      types: Array.isArray(f.types)
        ? (f.types as ScheduleEventType[])
        : prev.types,
      person: typeof f.person === "string" ? f.person : "",
      teamId: typeof f.teamId === "string" ? f.teamId : "",
      pmbokArea: typeof f.pmbokArea === "string" ? f.pmbokArea : "",
      showCriticalOnly: Boolean(f.showCriticalOnly),
      showConflictsOnly: Boolean(f.showConflictsOnly),
      query: typeof f.query === "string" ? f.query : "",
      projectId:
        typeof f.projectId === "string" ? f.projectId : prev.projectId,
    }));
    if (f.zoom === "day" || f.zoom === "week" || f.zoom === "month" || f.zoom === "quarter") {
      setZoom(f.zoom);
    }
    if (f.calMode === "day" || f.calMode === "week" || f.calMode === "month") {
      setCalMode(f.calMode);
    }
    if (f.lens === "gantt" || f.lens === "calendar") setLens(f.lens);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
          <p className="mt-1 max-w-3xl text-sm text-[var(--muted)]">{description}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className={`rounded-md px-3 py-1.5 text-sm ${
              lens === "gantt"
                ? "bg-[var(--brand)] text-white"
                : "border border-[var(--border)] bg-[var(--surface)]"
            }`}
            onClick={() => setLens("gantt")}
          >
            Gantt
          </button>
          <button
            type="button"
            className={`rounded-md px-3 py-1.5 text-sm ${
              lens === "calendar"
                ? "bg-[var(--brand)] text-white"
                : "border border-[var(--border)] bg-[var(--surface)]"
            }`}
            onClick={() => setLens("calendar")}
          >
            Calendar
          </button>
        </div>
      </div>

      {bundle.conflicts.length > 0 ? (
        <div className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-950">
          <strong>{bundle.conflicts.length}</strong> schedule warning
          {bundle.conflicts.length === 1 ? "" : "s"} (dependency / auto-manual /
          baseline). Conflicts are never applied silently — confirm in the dialog or
          drawer.
        </div>
      ) : null}

      {message ? (
        <div className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm">
          {message}
          <button
            type="button"
            className="ml-3 text-[var(--muted)] underline"
            onClick={() => setMessage(null)}
          >
            dismiss
          </button>
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-3 text-sm">
        <input
          placeholder="Search"
          value={filters.query}
          onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
          className="rounded-md border border-[var(--border)] px-2 py-1"
        />
        {!projectId ? (
          <select
            value={filters.projectId}
            onChange={(e) =>
              setFilters((f) => ({ ...f, projectId: e.target.value }))
            }
            className="rounded-md border border-[var(--border)] px-2 py-1"
          >
            <option value="">All projects</option>
            {bundle.projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.key}
              </option>
            ))}
          </select>
        ) : null}
        <select
          value={filters.person}
          onChange={(e) => setFilters((f) => ({ ...f, person: e.target.value }))}
          className="rounded-md border border-[var(--border)] px-2 py-1"
        >
          <option value="">All people</option>
          {bundle.people.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <select
          value={filters.teamId}
          onChange={(e) => setFilters((f) => ({ ...f, teamId: e.target.value }))}
          className="rounded-md border border-[var(--border)] px-2 py-1"
        >
          <option value="">All teams</option>
          {bundle.teams
            .filter((t) => !filters.projectId || t.projectId === filters.projectId)
            .map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
        </select>
        <select
          value={filters.pmbokArea}
          onChange={(e) =>
            setFilters((f) => ({ ...f, pmbokArea: e.target.value }))
          }
          className="rounded-md border border-[var(--border)] px-2 py-1"
        >
          <option value="">All PMBOK areas</option>
          {PMBOK_AREAS.map((a) => (
            <option key={a.slug} value={a.slug}>
              {a.short}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-1 text-xs">
          <input
            type="checkbox"
            checked={filters.showCriticalOnly}
            onChange={(e) =>
              setFilters((f) => ({ ...f, showCriticalOnly: e.target.checked }))
            }
          />
          Critical path
        </label>
        <label className="flex items-center gap-1 text-xs">
          <input
            type="checkbox"
            checked={filters.showConflictsOnly}
            onChange={(e) =>
              setFilters((f) => ({ ...f, showConflictsOnly: e.target.checked }))
            }
          />
          Conflicts only
        </label>
        <div className="flex flex-wrap gap-1">
          {SCHEDULE_EVENT_TYPES.map((t) => {
            const on = filters.types.includes(t);
            return (
              <button
                key={t}
                type="button"
                className={`rounded-full px-2 py-0.5 text-[11px] text-white ${
                  on ? "" : "opacity-40"
                }`}
                style={{ background: EVENT_TYPE_META[t].color }}
                onClick={() =>
                  setFilters((f) => ({
                    ...f,
                    types: on
                      ? f.types.filter((x) => x !== t)
                      : [...f.types, t],
                  }))
                }
              >
                {EVENT_TYPE_META[t].icon} {EVENT_TYPE_META[t].label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        {lens === "gantt" ? (
          <div className="flex gap-1">
            {(["day", "week", "month", "quarter"] as GanttZoom[]).map((z) => (
              <button
                key={z}
                type="button"
                className={`rounded-md px-2 py-1 capitalize ${
                  zoom === z
                    ? "bg-[var(--accent)] text-white"
                    : "border border-[var(--border)]"
                }`}
                onClick={() => setZoom(z)}
              >
                {z}
              </button>
            ))}
          </div>
        ) : (
          <div className="flex gap-1">
            {(["month", "week", "day"] as CalendarMode[]).map((m) => (
              <button
                key={m}
                type="button"
                className={`rounded-md px-2 py-1 capitalize ${
                  calMode === m
                    ? "bg-[var(--accent)] text-white"
                    : "border border-[var(--border)]"
                }`}
                onClick={() => setCalMode(m)}
              >
                {m}
              </button>
            ))}
          </div>
        )}

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <select
            className="rounded-md border border-[var(--border)] px-2 py-1"
            defaultValue=""
            onChange={(e) => {
              const view = bundle.savedViews.find((v) => v.id === e.target.value);
              if (view) applySavedView(view.filters);
              e.target.value = "";
            }}
          >
            <option value="">Saved views…</option>
            {bundle.savedViews.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
          <input
            value={viewName}
            onChange={(e) => setViewName(e.target.value)}
            placeholder="New view name"
            className="rounded-md border border-[var(--border)] px-2 py-1"
          />
          <button
            type="button"
            onClick={() => void saveView()}
            className="rounded-md border border-[var(--border)] px-2 py-1"
          >
            Save view
          </button>
        </div>
      </div>

      {lens === "gantt" ? (
        <GanttBoard
          events={events}
          dependencies={ganttDeps}
          holidays={bundle.holidays}
          weekendDays={bundle.weekendDays}
          zoom={zoom}
          onSelect={(e) => setSelectedKey(e.key)}
          onMove={onMoveDates}
        />
      ) : (
        <CalendarBoard
          events={events}
          holidays={bundle.holidays}
          weekendDays={bundle.weekendDays}
          mode={calMode}
          onSelect={(e) => setSelectedKey(e.key)}
          onDropDate={onDropDate}
        />
      )}

      <ScheduleDrawer
        event={selected}
        dependencies={bundle.dependencies}
        allEvents={bundle.events}
        teams={bundle.teams}
        busy={pending}
        onClose={() => setSelectedKey(null)}
        onSave={async (payload) => {
          await applyMove(payload, true);
        }}
        onAddDependency={onAddDependency}
        onRemoveDependency={onRemoveDependency}
      />

      {pendingConflicts ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-md rounded-lg bg-[var(--surface)] p-4 shadow-xl">
            <h3 className="text-lg font-semibold">Dependency warning</h3>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Applying this change would break or stretch dependency constraints.
              Confirm to save anyway — silent breaks are not allowed.
            </p>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
              {pendingConflicts.conflicts.map((c, i) => (
                <li key={`${c.code}-${i}`}>{c.message}</li>
              ))}
            </ul>
            <div className="mt-4 flex gap-2">
              <button
                type="button"
                className="rounded-md bg-[var(--brand)] px-3 py-2 text-sm text-white"
                onClick={() => void applyMove(pendingConflicts.payload, true)}
              >
                Apply anyway
              </button>
              <button
                type="button"
                className="rounded-md border border-[var(--border)] px-3 py-2 text-sm"
                onClick={() => setPendingConflicts(null)}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
