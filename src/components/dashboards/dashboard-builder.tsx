"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  DangerButton,
  FieldLabel,
  FormError,
  PrimaryButton,
  SecondaryButton,
  TextInput,
  TextSelect,
  TextTextarea,
} from "@/components/form-controls";
import { WidgetBody } from "@/components/dashboards/widget-views";
import type { DashboardMetrics } from "@/lib/dashboards/metrics";
import {
  ROLE_TEMPLATE_LABELS,
  WIDGET_CATALOG,
  WIDGET_TYPES,
  type WidgetTypeValue,
} from "@/lib/dashboards/types";

export type DashboardWidgetDto = {
  id: string;
  widgetType: WidgetTypeValue;
  title: string;
  groupKey: string | null;
  x: number;
  y: number;
  w: number;
  h: number;
  config: unknown;
  narrative: string | null;
  sortOrder: number;
};

export type DashboardDto = {
  id: string;
  name: string;
  description: string | null;
  scope: string;
  projectId: string | null;
  portfolioId: string | null;
  roleTemplate: keyof typeof ROLE_TEMPLATE_LABELS;
  isTemplate: boolean;
  layoutCols: number;
  widgets: DashboardWidgetDto[];
  digests?: {
    id: string;
    cadence: string;
    channel: string;
    target: string | null;
    enabled: boolean;
    notes: string | null;
  }[];
  snapshots?: { id: string; label: string | null; capturedAt: string }[];
  project?: { id: string; key: string; name: string } | null;
};

type ProjectOption = { id: string; key: string; name: string };

type Props = {
  initial: DashboardDto;
  initialMetrics: DashboardMetrics;
  projects?: ProjectOption[];
  /** When set, metrics always scoped to this project */
  lockProjectId?: string | null;
};

export function DashboardBuilder({
  initial,
  initialMetrics,
  projects = [],
  lockProjectId,
}: Props) {
  const router = useRouter();
  const [dashboard, setDashboard] = useState(initial);
  const [metrics, setMetrics] = useState<DashboardMetrics>(initialMetrics);
  const [editMode, setEditMode] = useState(!initial.isTemplate);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [dragId, setDragId] = useState<string | null>(null);
  const [drillFilter, setDrillFilter] = useState<string | null>(null);
  const [filterProjectId, setFilterProjectId] = useState(
    lockProjectId ?? initial.projectId ?? "",
  );
  const [narrativeDrafts, setNarrativeDrafts] = useState<Record<string, string>>({});
  const [newWidgetType, setNewWidgetType] = useState<WidgetTypeValue>("RAG_HEALTH");
  const [digestForm, setDigestForm] = useState({
    cadence: "WEEKLY",
    channel: "EMAIL",
    target: "",
  });

  const groups = useMemo(() => {
    const map = new Map<string, DashboardWidgetDto[]>();
    for (const widget of dashboard.widgets) {
      const key = widget.groupKey || "Other";
      const list = map.get(key) ?? [];
      list.push(widget);
      map.set(key, list);
    }
    return [...map.entries()];
  }, [dashboard.widgets]);

  async function loadMetrics(projectIdOverride?: string) {
    const params = new URLSearchParams();
    const projectId = lockProjectId || projectIdOverride || filterProjectId;
    if (projectId) params.set("projectId", projectId);
    const response = await fetch(`/api/dashboards/${dashboard.id}/metrics?${params}`);
    const data = await response.json();
    if (!response.ok) {
      setError(data.error ?? "Failed to load metrics");
      return;
    }
    setMetrics(data.metrics);
  }

  function refresh() {
    router.refresh();
  }

  async function saveLayout(widgets: DashboardWidgetDto[]) {
    setError(null);
    const response = await fetch(`/api/dashboards/${dashboard.id}/layout`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        widgets: widgets.map((w, index) => ({
          id: w.id,
          x: w.x,
          y: w.y,
          w: w.w,
          h: w.h,
          sortOrder: index,
        })),
      }),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error ?? "Layout save failed");
      return;
    }
    setDashboard(data);
    setMessage("Layout saved");
    refresh();
  }

  async function addWidget() {
    setError(null);
    const response = await fetch(`/api/dashboards/${dashboard.id}/widgets`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ widgetType: newWidgetType }),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error ?? "Add widget failed");
      return;
    }
    setDashboard((current) => ({ ...current, widgets: [...current.widgets, data] }));
    refresh();
  }

  async function removeWidget(widgetId: string) {
    setError(null);
    const response = await fetch(`/api/dashboards/${dashboard.id}/widgets/${widgetId}`, {
      method: "DELETE",
    });
    if (!response.ok) {
      const data = await response.json();
      setError(data.error ?? "Delete failed");
      return;
    }
    setDashboard((current) => ({
      ...current,
      widgets: current.widgets.filter((w) => w.id !== widgetId),
    }));
    refresh();
  }

  async function patchWidget(widgetId: string, body: Record<string, unknown>) {
    const response = await fetch(`/api/dashboards/${dashboard.id}/widgets/${widgetId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error ?? "Update failed");
      return;
    }
    setDashboard((current) => ({
      ...current,
      widgets: current.widgets.map((w) => (w.id === widgetId ? { ...w, ...data } : w)),
    }));
  }

  function resizeWidget(widgetId: string, deltaW: number, deltaH: number) {
    setDashboard((current) => {
      const widgets = current.widgets.map((w) =>
        w.id === widgetId
          ? {
              ...w,
              w: Math.max(1, Math.min(current.layoutCols, w.w + deltaW)),
              h: Math.max(1, Math.min(12, w.h + deltaH)),
            }
          : w,
      );
      startTransition(() => {
        void saveLayout(widgets);
      });
      return { ...current, widgets };
    });
  }

  function onDrop(targetId: string) {
    if (!dragId || dragId === targetId) return;
    setDashboard((current) => {
      const widgets = [...current.widgets];
      const from = widgets.findIndex((w) => w.id === dragId);
      const to = widgets.findIndex((w) => w.id === targetId);
      if (from < 0 || to < 0) return current;
      const [moved] = widgets.splice(from, 1);
      widgets.splice(to, 0, moved);
      // Recalculate y stacking in visual order while preserving widths
      let cursorY = 1;
      const laidOut = widgets.map((w) => {
        const next = { ...w, y: cursorY, x: 1 };
        cursorY += w.h;
        return next;
      });
      startTransition(() => {
        void saveLayout(laidOut);
      });
      return { ...current, widgets: laidOut };
    });
    setDragId(null);
  }

  async function captureSnapshot() {
    setError(null);
    const response = await fetch(`/api/dashboards/${dashboard.id}/snapshots`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ label: `Snapshot ${new Date().toISOString().slice(0, 16)}` }),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error ?? "Snapshot failed");
      return;
    }
    setMessage(`Snapshot saved (${data.id.slice(0, 8)}…)`);
    refresh();
  }

  async function createDigest(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    const response = await fetch(`/api/dashboards/${dashboard.id}/digests`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        cadence: digestForm.cadence,
        channel: digestForm.channel,
        target: digestForm.target || null,
        enabled: false,
      }),
    });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error ?? "Digest stub failed");
      return;
    }
    setMessage("Digest stub created (delivery not wired)");
    setDashboard((current) => ({
      ...current,
      digests: [data, ...(current.digests ?? [])],
    }));
  }

  async function exportStub(format: "PDF" | "CSV" | "EMAIL") {
    setError(null);
    const response = await fetch(`/api/dashboards/${dashboard.id}/export`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ format }),
    });
    if (format === "CSV") {
      if (!response.ok) {
        setError("CSV export failed");
        return;
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `dashboard-${dashboard.id}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      setMessage("CSV stub downloaded");
      return;
    }
    const data = await response.json();
    if (!response.ok) {
      setError(data.error ?? "Export failed");
      return;
    }
    setMessage(data.message ?? `${format} stub accepted`);
  }

  const catalogByGroup = useMemo(() => {
    const map = new Map<string, WidgetTypeValue[]>();
    for (const type of WIDGET_TYPES) {
      const group = WIDGET_CATALOG[type].group;
      const list = map.get(group) ?? [];
      list.push(type);
      map.set(group, list);
    }
    return [...map.entries()];
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm text-[var(--muted)]">
            {ROLE_TEMPLATE_LABELS[dashboard.roleTemplate]} · {dashboard.scope}
            {dashboard.isTemplate ? " · template" : ""}
            {dashboard.project ? ` · ${dashboard.project.key}` : ""}
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight">{dashboard.name}</h1>
          {dashboard.description ? (
            <p className="mt-2 max-w-3xl text-[var(--muted)]">{dashboard.description}</p>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          {!lockProjectId && projects.length > 0 ? (
            <TextSelect
              aria-label="Cross-filter project"
              value={filterProjectId}
              onChange={(e) => {
                const value = e.target.value;
                setFilterProjectId(value);
                startTransition(() => {
                  void loadMetrics(value);
                });
              }}
            >
              <option value="">All projects in scope</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.key} — {p.name}
                </option>
              ))}
            </TextSelect>
          ) : null}
          <SecondaryButton
            type="button"
            onClick={() => {
              startTransition(() => {
                void loadMetrics();
              });
            }}
            disabled={pending}
          >
            Refresh metrics
          </SecondaryButton>
          <SecondaryButton type="button" onClick={() => setDrillFilter(null)} disabled={!drillFilter}>
            Clear drill-down
          </SecondaryButton>
          <SecondaryButton type="button" onClick={() => setEditMode((v) => !v)}>
            {editMode ? "Done editing" : "Edit layout"}
          </SecondaryButton>
          <SecondaryButton type="button" onClick={() => void captureSnapshot()} disabled={pending}>
            Snapshot
          </SecondaryButton>
          <SecondaryButton type="button" onClick={() => void exportStub("CSV")}>
            CSV
          </SecondaryButton>
          <SecondaryButton type="button" onClick={() => void exportStub("PDF")}>
            PDF stub
          </SecondaryButton>
          <SecondaryButton type="button" onClick={() => void exportStub("EMAIL")}>
            Email stub
          </SecondaryButton>
        </div>
      </div>

      <FormError message={error} />
      {message ? (
        <p className="rounded-md border border-[var(--border)] bg-[var(--brand-soft)] px-3 py-2 text-sm text-[var(--brand)]">
          {message}
        </p>
      ) : null}

      {drillFilter ? (
        <p className="text-sm text-[var(--muted)]">
          Cross-filter active: <span className="font-medium text-[var(--foreground)]">{drillFilter}</span>
        </p>
      ) : null}

      {editMode && !dashboard.isTemplate ? (
        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--muted)]">
            Add widget
          </h2>
          <div className="mt-3 flex flex-wrap items-end gap-3">
            <div className="min-w-[220px] flex-1">
              <FieldLabel htmlFor="widget-type">Widget type (PMBOK groups)</FieldLabel>
              <TextSelect
                id="widget-type"
                value={newWidgetType}
                onChange={(e) => setNewWidgetType(e.target.value as WidgetTypeValue)}
              >
                {catalogByGroup.map(([group, types]) => (
                  <optgroup key={group} label={group}>
                    {types.map((type) => (
                      <option key={type} value={type}>
                        {WIDGET_CATALOG[type].label}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </TextSelect>
            </div>
            <PrimaryButton type="button" onClick={() => void addWidget()}>
              Add to canvas
            </PrimaryButton>
          </div>
          <p className="mt-2 text-xs text-[var(--muted)]">
            Drag widgets to reorder · use resize controls on each tile · narrative widgets support
            free text.
          </p>
        </div>
      ) : null}

      <div
        className="grid gap-4"
        style={{
          gridTemplateColumns: `repeat(${dashboard.layoutCols}, minmax(0, 1fr))`,
        }}
      >
        {dashboard.widgets.map((widget) => (
          <article
            key={widget.id}
            draggable={editMode && !dashboard.isTemplate}
            onDragStart={() => setDragId(widget.id)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => onDrop(widget.id)}
            className="flex flex-col rounded-lg border border-[var(--border)] bg-[var(--surface)] shadow-sm"
            style={{
              gridColumn: `${widget.x} / span ${widget.w}`,
              gridRow: `span ${widget.h}`,
              minHeight: `${Math.max(8, widget.h * 4.5)}rem`,
            }}
          >
            <header className="flex items-start justify-between gap-2 border-b border-[var(--border)] px-3 py-2">
              <div>
                <h3 className="text-sm font-semibold text-[var(--foreground)]">{widget.title}</h3>
                {widget.groupKey ? (
                  <p className="text-[11px] uppercase tracking-wide text-[var(--muted)]">
                    {widget.groupKey}
                  </p>
                ) : null}
              </div>
              {editMode && !dashboard.isTemplate ? (
                <div className="flex flex-wrap gap-1">
                  <SecondaryButton
                    type="button"
                    className="!px-2 !py-1 text-xs"
                    onClick={() => resizeWidget(widget.id, -1, 0)}
                  >
                    −W
                  </SecondaryButton>
                  <SecondaryButton
                    type="button"
                    className="!px-2 !py-1 text-xs"
                    onClick={() => resizeWidget(widget.id, 1, 0)}
                  >
                    +W
                  </SecondaryButton>
                  <SecondaryButton
                    type="button"
                    className="!px-2 !py-1 text-xs"
                    onClick={() => resizeWidget(widget.id, 0, -1)}
                  >
                    −H
                  </SecondaryButton>
                  <SecondaryButton
                    type="button"
                    className="!px-2 !py-1 text-xs"
                    onClick={() => resizeWidget(widget.id, 0, 1)}
                  >
                    +H
                  </SecondaryButton>
                  <DangerButton
                    type="button"
                    className="!px-2 !py-1 text-xs"
                    onClick={() => void removeWidget(widget.id)}
                  >
                    Remove
                  </DangerButton>
                </div>
              ) : null}
            </header>
            <div className="flex-1 overflow-auto p-3">
              {widget.widgetType === "NARRATIVE" && editMode && !dashboard.isTemplate ? (
                <div className="space-y-2">
                  <TextTextarea
                    rows={4}
                    value={narrativeDrafts[widget.id] ?? widget.narrative ?? ""}
                    onChange={(e) =>
                      setNarrativeDrafts((current) => ({ ...current, [widget.id]: e.target.value }))
                    }
                  />
                  <PrimaryButton
                    type="button"
                    className="!py-1.5 text-xs"
                    onClick={() =>
                      void patchWidget(widget.id, {
                        narrative: narrativeDrafts[widget.id] ?? widget.narrative ?? "",
                      })
                    }
                  >
                    Save narrative
                  </PrimaryButton>
                </div>
              ) : (
                <WidgetBody
                  type={widget.widgetType}
                  metrics={metrics}
                  narrative={widget.narrative}
                  drillFilter={drillFilter}
                  onDrill={setDrillFilter}
                />
              )}
            </div>
          </article>
        ))}
      </div>

      {groups.length > 1 ? (
        <p className="text-xs text-[var(--muted)]">
          Widget groups on this board: {groups.map(([name]) => name).join(" · ")}
        </p>
      ) : null}

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
          <h2 className="font-semibold">Historical snapshots</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Capture a frozen metrics payload for later compare.
          </p>
          <ul className="mt-3 space-y-1 text-sm">
            {(dashboard.snapshots ?? []).length === 0 ? (
              <li className="text-[var(--muted)]">No snapshots yet.</li>
            ) : (
              (dashboard.snapshots ?? []).map((snap) => (
                <li key={snap.id} className="flex justify-between gap-2 border-b border-[var(--border)] py-1">
                  <span>{snap.label ?? "Untitled"}</span>
                  <span className="text-xs text-[var(--muted)]">
                    {new Date(snap.capturedAt).toLocaleString()}
                  </span>
                </li>
              ))
            )}
          </ul>
        </div>

        <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
          <h2 className="font-semibold">Scheduled digests (stubs)</h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Register email / PDF / CSV hooks — delivery runners deferred.
          </p>
          <form className="mt-3 grid gap-2 sm:grid-cols-3" onSubmit={createDigest}>
            <div>
              <FieldLabel htmlFor="cadence">Cadence</FieldLabel>
              <TextSelect
                id="cadence"
                value={digestForm.cadence}
                onChange={(e) => setDigestForm((c) => ({ ...c, cadence: e.target.value }))}
              >
                <option value="DAILY">Daily</option>
                <option value="WEEKLY">Weekly</option>
                <option value="MONTHLY">Monthly</option>
              </TextSelect>
            </div>
            <div>
              <FieldLabel htmlFor="channel">Channel</FieldLabel>
              <TextSelect
                id="channel"
                value={digestForm.channel}
                onChange={(e) => setDigestForm((c) => ({ ...c, channel: e.target.value }))}
              >
                <option value="EMAIL">Email</option>
                <option value="PDF">PDF</option>
                <option value="CSV">CSV</option>
              </TextSelect>
            </div>
            <div>
              <FieldLabel htmlFor="target">Target</FieldLabel>
              <TextInput
                id="target"
                placeholder="ops@example.com"
                value={digestForm.target}
                onChange={(e) => setDigestForm((c) => ({ ...c, target: e.target.value }))}
              />
            </div>
            <div className="sm:col-span-3">
              <PrimaryButton type="submit">Add digest stub</PrimaryButton>
            </div>
          </form>
          <ul className="mt-3 space-y-1 text-sm">
            {(dashboard.digests ?? []).map((d) => (
              <li key={d.id} className="border-b border-[var(--border)] py-1">
                {d.cadence} · {d.channel}
                {d.target ? ` → ${d.target}` : ""} {d.enabled ? "(enabled)" : "(disabled)"}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
