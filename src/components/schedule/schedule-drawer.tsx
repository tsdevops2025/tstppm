"use client";

import type { ScheduleDependency, ScheduleEvent } from "@/lib/schedule/types";
import { DEPENDENCY_TYPES } from "@/lib/schedule/types";
import { EVENT_TYPE_META, formatDay, fromInputDate, toInputDate } from "@/lib/schedule/ui";

type Props = {
  event: ScheduleEvent | null;
  dependencies: ScheduleDependency[];
  allEvents: ScheduleEvent[];
  teams: { id: string; name: string; projectId: string }[];
  onClose: () => void;
  onSave: (payload: Record<string, unknown>) => Promise<void>;
  onAddDependency: (payload: {
    successorKey: string;
    dependsOnId: string;
    type: string;
    lagDays: number;
  }) => Promise<void>;
  onRemoveDependency: (dep: ScheduleDependency) => Promise<void>;
  busy?: boolean;
};

export function ScheduleDrawer({
  event,
  dependencies,
  allEvents,
  teams,
  onClose,
  onSave,
  onAddDependency,
  onRemoveDependency,
  busy,
}: Props) {
  if (!event) return null;

  const meta = EVENT_TYPE_META[event.type];
  const incoming = dependencies.filter((d) => d.successorId === event.id);
  const projectTeams = teams.filter((t) => t.projectId === event.projectId);
  const candidates = allEvents.filter(
    (e) =>
      e.projectId === event.projectId &&
      e.id !== event.id &&
      ((event.type === "wbs" && e.type === "wbs") ||
        (event.type === "milestone" && e.type === "milestone")),
  );

  return (
    <aside
      className="fixed inset-y-0 right-0 z-40 flex w-full max-w-md flex-col border-l border-[var(--border)] bg-[var(--surface)] shadow-xl"
      aria-label="Schedule details"
    >
      <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] px-4 py-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">
            {meta.label} · {event.projectKey}
          </p>
          <h2 className="mt-1 text-lg font-semibold text-[var(--foreground)]">
            {event.wbsCode ? `${event.wbsCode} · ` : ""}
            {event.title}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md px-2 py-1 text-sm text-[var(--muted)] hover:bg-[var(--surface-hover)]"
        >
          Close
        </button>
      </div>

      <form
        className="flex flex-1 flex-col gap-4 overflow-y-auto px-4 py-4"
        onSubmit={async (e) => {
          e.preventDefault();
          const fd = new FormData(e.currentTarget);
          await onSave({
            key: event.key,
            title: String(fd.get("title") || event.title),
            start: fromInputDate(String(fd.get("start") || "")),
            end: fromInputDate(String(fd.get("end") || "")) ?? fromInputDate(String(fd.get("start") || "")),
            scheduleMode: String(fd.get("scheduleMode") || event.scheduleMode || "MANUAL"),
            percentComplete: Number(fd.get("percentComplete") || 0),
            assigneeName: String(fd.get("assigneeName") || ""),
            teamId: String(fd.get("teamId") || ""),
            dictionaryDef: String(fd.get("dictionaryDef") || ""),
            acceptanceCriteria: String(fd.get("acceptanceCriteria") || ""),
            responsibleRole: String(fd.get("responsibleRole") || ""),
            description: String(fd.get("description") || ""),
            status: String(fd.get("status") || ""),
            acknowledgeConflicts: true,
          });
        }}
      >
        {(event.conflicts?.length ?? 0) > 0 ? (
          <div className="rounded-md border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-950">
            <p className="font-medium">Schedule warnings</p>
            <ul className="mt-1 list-disc pl-4">
              {event.conflicts!.map((c, i) => (
                <li key={`${c.code}-${i}`}>{c.message}</li>
              ))}
            </ul>
          </div>
        ) : null}

        <label className="block text-sm">
          <span className="text-[var(--muted)]">Title</span>
          <input
            name="title"
            defaultValue={event.title}
            className="mt-1 w-full rounded-md border border-[var(--border)] bg-white px-3 py-2"
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm">
            <span className="text-[var(--muted)]">Start</span>
            <input
              name="start"
              type="date"
              defaultValue={toInputDate(event.start)}
              className="mt-1 w-full rounded-md border border-[var(--border)] bg-white px-3 py-2"
            />
          </label>
          <label className="block text-sm">
            <span className="text-[var(--muted)]">End</span>
            <input
              name="end"
              type="date"
              defaultValue={toInputDate(event.end)}
              className="mt-1 w-full rounded-md border border-[var(--border)] bg-white px-3 py-2"
            />
          </label>
        </div>

        {event.type === "wbs" ? (
          <>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm">
                <span className="text-[var(--muted)]">Schedule mode</span>
                <select
                  name="scheduleMode"
                  defaultValue={event.scheduleMode ?? "MANUAL"}
                  className="mt-1 w-full rounded-md border border-[var(--border)] bg-white px-3 py-2"
                >
                  <option value="MANUAL">Manual</option>
                  <option value="AUTO">Auto-Schedule</option>
                </select>
              </label>
              <label className="block text-sm">
                <span className="text-[var(--muted)]">% complete</span>
                <input
                  name="percentComplete"
                  type="number"
                  min={0}
                  max={100}
                  defaultValue={event.percentComplete ?? 0}
                  className="mt-1 w-full rounded-md border border-[var(--border)] bg-white px-3 py-2"
                />
              </label>
            </div>
            <label className="block text-sm">
              <span className="text-[var(--muted)]">Assignee</span>
              <input
                name="assigneeName"
                defaultValue={event.assigneeName ?? ""}
                className="mt-1 w-full rounded-md border border-[var(--border)] bg-white px-3 py-2"
              />
            </label>
            <label className="block text-sm">
              <span className="text-[var(--muted)]">Team</span>
              <select
                name="teamId"
                defaultValue={event.teamId ?? ""}
                className="mt-1 w-full rounded-md border border-[var(--border)] bg-white px-3 py-2"
              >
                <option value="">—</option>
                {projectTeams.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="block text-sm">
              <span className="text-[var(--muted)]">Responsible role</span>
              <input
                name="responsibleRole"
                defaultValue={event.responsibleRole ?? ""}
                className="mt-1 w-full rounded-md border border-[var(--border)] bg-white px-3 py-2"
              />
            </label>
            <label className="block text-sm">
              <span className="text-[var(--muted)]">WBS dictionary</span>
              <textarea
                name="dictionaryDef"
                rows={3}
                defaultValue={event.dictionaryDef ?? ""}
                className="mt-1 w-full rounded-md border border-[var(--border)] bg-white px-3 py-2"
              />
            </label>
            <label className="block text-sm">
              <span className="text-[var(--muted)]">Acceptance criteria</span>
              <textarea
                name="acceptanceCriteria"
                rows={3}
                defaultValue={event.acceptanceCriteria ?? ""}
                className="mt-1 w-full rounded-md border border-[var(--border)] bg-white px-3 py-2"
              />
            </label>
          </>
        ) : (
          <label className="block text-sm">
            <span className="text-[var(--muted)]">Description</span>
            <textarea
              name="description"
              rows={3}
              defaultValue={event.description ?? ""}
              className="mt-1 w-full rounded-md border border-[var(--border)] bg-white px-3 py-2"
            />
          </label>
        )}

        {event.baselineStart || event.baselineEnd ? (
          <p className="text-xs text-[var(--muted)]">
            Baseline: {formatDay(event.baselineStart)} → {formatDay(event.baselineEnd)}
          </p>
        ) : null}

        {(event.type === "wbs" || event.type === "milestone") && (
          <div className="space-y-2 rounded-md border border-[var(--border)] p-3">
            <p className="text-sm font-medium">Dependencies</p>
            {incoming.length === 0 ? (
              <p className="text-xs text-[var(--muted)]">No predecessors.</p>
            ) : (
              <ul className="space-y-1 text-sm">
                {incoming.map((dep) => {
                  const pred = allEvents.find((e) => e.id === dep.predecessorId);
                  return (
                    <li
                      key={dep.id}
                      className="flex items-center justify-between gap-2 rounded bg-[var(--surface-hover)] px-2 py-1"
                    >
                      <span>
                        {dep.type}
                        {dep.lagDays ? ` / lag ${dep.lagDays}d` : ""} ←{" "}
                        {pred?.title ?? dep.predecessorId}
                      </span>
                      <button
                        type="button"
                        className="text-xs text-red-700 hover:underline"
                        onClick={() => onRemoveDependency(dep)}
                      >
                        Remove
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            <div className="grid grid-cols-[1fr_auto_auto_auto] gap-2">
              <select
                id={`dep-pred-${event.id}`}
                className="rounded-md border border-[var(--border)] bg-white px-2 py-1 text-sm"
                defaultValue=""
              >
                <option value="">Predecessor…</option>
                {candidates.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.wbsCode ? `${c.wbsCode} ` : ""}
                    {c.title}
                  </option>
                ))}
              </select>
              <select
                id={`dep-type-${event.id}`}
                className="rounded-md border border-[var(--border)] bg-white px-2 py-1 text-sm"
                defaultValue="FS"
              >
                {DEPENDENCY_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <input
                id={`dep-lag-${event.id}`}
                type="number"
                defaultValue={0}
                title="Lag days (negative = lead)"
                className="w-16 rounded-md border border-[var(--border)] bg-white px-2 py-1 text-sm"
              />
              <button
                type="button"
                className="rounded-md bg-[var(--brand)] px-2 py-1 text-sm text-white"
                onClick={async () => {
                  const pred = (
                    document.getElementById(`dep-pred-${event.id}`) as HTMLSelectElement
                  ).value;
                  const type = (
                    document.getElementById(`dep-type-${event.id}`) as HTMLSelectElement
                  ).value;
                  const lag = Number(
                    (document.getElementById(`dep-lag-${event.id}`) as HTMLInputElement)
                      .value || 0,
                  );
                  if (!pred) return;
                  await onAddDependency({
                    successorKey: event.key,
                    dependsOnId: pred,
                    type,
                    lagDays: lag,
                  });
                }}
              >
                Add
              </button>
            </div>
          </div>
        )}

        <div className="mt-auto flex gap-2 border-t border-[var(--border)] pt-3">
          <button
            type="submit"
            disabled={busy}
            className="rounded-md bg-[var(--brand)] px-3 py-2 text-sm font-medium text-white disabled:opacity-60"
          >
            {busy ? "Saving…" : "Save"}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md border border-[var(--border)] px-3 py-2 text-sm"
          >
            Cancel
          </button>
        </div>
      </form>
    </aside>
  );
}
