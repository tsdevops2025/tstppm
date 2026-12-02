"use client";

import type { DashboardMetrics } from "@/lib/dashboards/metrics";
import type { WidgetTypeValue } from "@/lib/dashboards/types";

type RagStatus = "green" | "amber" | "red" | "unknown";

const RAG_COLORS: Record<RagStatus, string> = {
  green: "bg-emerald-600",
  amber: "bg-amber-500",
  red: "bg-red-600",
  unknown: "bg-slate-400",
};

function Metric({ label, value }: { label: string; value: string | number | null | undefined }) {
  return (
    <div className="rounded-md border border-[var(--border)] bg-[var(--background)] px-3 py-2">
      <div className="text-xs uppercase tracking-wide text-[var(--muted)]">{label}</div>
      <div className="mt-0.5 text-lg font-semibold tabular-nums text-[var(--foreground)]">
        {value ?? "—"}
      </div>
    </div>
  );
}

function BarRow({ label, pct, tone = "brand" }: { label: string; pct: number; tone?: "brand" | "amber" | "red" }) {
  const color =
    tone === "red" ? "bg-red-500" : tone === "amber" ? "bg-amber-500" : "bg-[var(--brand)]";
  return (
    <div className="space-y-1">
      <div className="flex justify-between gap-2 text-xs text-[var(--muted)]">
        <span className="truncate">{label}</span>
        <span className="tabular-nums">{Math.round(pct)}%</span>
      </div>
      <div className="h-2 overflow-hidden rounded bg-[var(--surface-hover)]">
        <div className={`h-full ${color}`} style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
      </div>
    </div>
  );
}

function SparkBars({
  values,
  labels,
}: {
  values: number[];
  labels?: string[];
}) {
  const max = Math.max(1, ...values);
  return (
    <div className="flex h-28 items-end gap-1">
      {values.map((value, index) => (
        <div key={labels?.[index] ?? index} className="flex flex-1 flex-col items-center gap-1">
          <div
            className="w-full rounded-t bg-[var(--brand)]/80"
            style={{ height: `${(value / max) * 100}%`, minHeight: value > 0 ? 4 : 0 }}
            title={`${labels?.[index] ?? index}: ${value}`}
          />
          {labels ? (
            <span className="max-w-full truncate text-[10px] text-[var(--muted)]">
              {labels[index]?.slice(5) ?? ""}
            </span>
          ) : null}
        </div>
      ))}
    </div>
  );
}

export function WidgetBody({
  type,
  metrics,
  narrative,
  drillFilter,
  onDrill,
}: {
  type: WidgetTypeValue;
  metrics: DashboardMetrics;
  narrative?: string | null;
  drillFilter?: string | null;
  onDrill?: (key: string) => void;
}) {
  if (type === "NARRATIVE") {
    return (
      <p className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--foreground)]">
        {narrative?.trim() || "Empty narrative — edit this widget to add commentary."}
      </p>
    );
  }

  switch (type) {
    case "RAG_HEALTH": {
      const data = metrics.RAG_HEALTH;
      return (
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
          {data.areas.map((area) => (
            <button
              key={area.key}
              type="button"
              onClick={() => onDrill?.(area.key)}
              className={`rounded-md border px-3 py-2 text-left transition ${
                drillFilter === area.key
                  ? "border-[var(--brand)] bg-[var(--brand-soft)]"
                  : "border-[var(--border)] bg-[var(--background)] hover:border-[var(--brand)]"
              }`}
            >
              <div className="flex items-center gap-2">
                <span className={`inline-block h-2.5 w-2.5 rounded-full ${RAG_COLORS[area.status as RagStatus]}`} />
                <span className="text-sm font-medium">{area.label}</span>
              </div>
              <p className="mt-1 text-xs text-[var(--muted)]">{area.detail}</p>
            </button>
          ))}
        </div>
      );
    }
    case "CR_BASELINE_DRIFT": {
      const data = metrics.CR_BASELINE_DRIFT;
      return (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <Metric label="Open CRs" value={data.openChangeRequests} />
            <Metric label="Locked baselines" value={data.lockedBaselines.length} />
          </div>
          <ul className="space-y-1 text-sm">
            {data.recentCrs.length === 0 ? (
              <li className="text-[var(--muted)]">No open change requests.</li>
            ) : (
              data.recentCrs.map((cr) => (
                <li key={cr.id} className="flex justify-between gap-2 border-b border-[var(--border)] py-1">
                  <span className="truncate">
                    CR-{cr.number} {cr.title}
                  </span>
                  <span className="text-xs text-[var(--muted)]">{cr.status}</span>
                </li>
              ))
            )}
          </ul>
        </div>
      );
    }
    case "WBS_COMPLETION": {
      const data = metrics.WBS_COMPLETION;
      return (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <Metric label="Avg %" value={`${Math.round(data.overallAvg)}%`} />
            <Metric label="Items" value={data.totalItems} />
            <Metric label="Done" value={data.completeItems} />
          </div>
          <div className="space-y-2">
            {data.roots.length === 0 ? (
              <p className="text-sm text-[var(--muted)]">No WBS items yet.</p>
            ) : (
              data.roots.map((root) => (
                <button
                  key={root.id}
                  type="button"
                  className="block w-full text-left"
                  onClick={() => onDrill?.(root.code)}
                >
                  <BarRow
                    label={`${root.code} ${root.name}`}
                    pct={root.percentComplete}
                    tone={root.percentComplete < 40 ? "red" : root.percentComplete < 70 ? "amber" : "brand"}
                  />
                </button>
              ))
            )}
          </div>
        </div>
      );
    }
    case "BURN_CHART": {
      const series = metrics.BURN_CHART.series;
      return (
        <div className="space-y-2">
          <SparkBars values={series.map((s) => s.completed)} labels={series.map((s) => s.week)} />
          <p className="text-xs text-[var(--muted)]">
            Completed vs remaining (latest remaining: {series.at(-1)?.remaining ?? 0})
          </p>
        </div>
      );
    }
    case "CFD": {
      const series = metrics.CFD.series;
      return (
        <div className="space-y-2">
          <SparkBars
            values={series.map((s) => s.todo + s.in_progress + s.done + s.other)}
            labels={series.map((s) => s.week)}
          />
          <div className="flex flex-wrap gap-3 text-xs text-[var(--muted)]">
            <span>Todo {series.at(-1)?.todo ?? 0}</span>
            <span>In progress {series.at(-1)?.in_progress ?? 0}</span>
            <span>Done {series.at(-1)?.done ?? 0}</span>
          </div>
        </div>
      );
    }
    case "EVM": {
      const e = metrics.EVM;
      return (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          <Metric label="SPI" value={e.spi} />
          <Metric label="SV" value={e.sv} />
          <Metric label="Slippage (d)" value={e.slippageDays} />
          <Metric label="PV" value={e.pv} />
          <Metric label="EV" value={e.ev} />
          <Metric label="Planned %" value={`${e.plannedPct}%`} />
        </div>
      );
    }
    case "MILESTONE_COUNTDOWN": {
      const items = metrics.MILESTONE_COUNTDOWN.items;
      return (
        <ul className="space-y-1 text-sm">
          {items.length === 0 ? (
            <li className="text-[var(--muted)]">No milestones.</li>
          ) : (
            items.map((m) => (
              <li
                key={m.id}
                className={`flex items-center justify-between gap-2 border-b border-[var(--border)] py-1 ${
                  m.slipped ? "text-red-700" : ""
                }`}
              >
                <span className="truncate">{m.name}</span>
                <span className="shrink-0 text-xs tabular-nums text-[var(--muted)]">
                  {m.daysRemaining == null
                    ? "—"
                    : m.daysRemaining >= 0
                      ? `${m.daysRemaining}d`
                      : `${Math.abs(m.daysRemaining)}d late`}
                </span>
              </li>
            ))
          )}
        </ul>
      );
    }
    case "BUDGET_ACTUALS": {
      const b = metrics.BUDGET_ACTUALS;
      return (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Metric label="Budget" value={b.budget} />
            <Metric label="Actual" value={b.actual} />
            <Metric label="CPI" value={b.cpi} />
            <Metric label="EAC" value={b.eac} />
          </div>
          <BarRow label="Burn" pct={b.burnPct} tone={b.burnPct > 100 ? "red" : b.burnPct > 85 ? "amber" : "brand"} />
          <div className="grid grid-cols-2 gap-2 text-xs text-[var(--muted)]">
            <span>ETC {b.etc}</span>
            <span>Remaining {b.remaining}</span>
          </div>
        </div>
      );
    }
    case "VENDOR_SPEND": {
      const vendors = metrics.VENDOR_SPEND.vendors;
      return (
        <ul className="space-y-1 text-sm">
          {vendors.length === 0 ? (
            <li className="text-[var(--muted)]">No vendor spend yet.</li>
          ) : (
            vendors.map((v) => (
              <li key={v.id} className="flex justify-between gap-2 border-b border-[var(--border)] py-1">
                <span className="truncate">{v.name}</span>
                <span className="tabular-nums">{v.total}</span>
              </li>
            ))
          )}
        </ul>
      );
    }
    case "RISK_HEATMAP": {
      const { grid, openCount } = metrics.RISK_HEATMAP;
      const max = Math.max(1, ...grid.flat());
      return (
        <div className="space-y-2">
          <p className="text-xs text-[var(--muted)]">{openCount} open risks · impact → · probability ↑</p>
          <div className="grid grid-cols-5 gap-1">
            {grid.map((row, ri) =>
              row.map((count, ci) => {
                const intensity = count / max;
                return (
                  <button
                    key={`${ri}-${ci}`}
                    type="button"
                    onClick={() => onDrill?.(`p${5 - ri}-i${ci + 1}`)}
                    className="aspect-square rounded text-[10px] font-medium text-white"
                    style={{
                      backgroundColor: count
                        ? `rgba(15, 110, 86, ${0.25 + intensity * 0.75})`
                        : "var(--surface-hover)",
                      color: count ? "#fff" : "var(--muted)",
                    }}
                    title={`P${5 - ri} × I${ci + 1}: ${count}`}
                  >
                    {count || ""}
                  </button>
                );
              }),
            )}
          </div>
        </div>
      );
    }
    case "ISSUE_AGING": {
      const data = metrics.ISSUE_AGING;
      return (
        <div className="space-y-3">
          <div className="grid grid-cols-3 gap-2">
            <Metric label="Open" value={data.openCount} />
            <Metric label="Blocked" value={data.blockedCount} />
            <Metric label="MTTR (d)" value={data.mttrDays} />
          </div>
          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            {Object.entries(data.agingBuckets).map(([bucket, count]) => (
              <div key={bucket} className="rounded border border-[var(--border)] px-2 py-2">
                <div className="text-lg font-semibold">{count}</div>
                <div className="text-[var(--muted)]">{bucket}</div>
              </div>
            ))}
          </div>
          {data.blockedWbs.length > 0 ? (
            <div>
              <p className="mb-1 text-xs font-medium uppercase tracking-wide text-[var(--muted)]">
                Blocked WBS
              </p>
              <ul className="text-sm">
                {data.blockedWbs.map((w) => (
                  <li key={w.id} className="truncate">
                    {w.code} {w.name}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      );
    }
    case "WORKLOAD_HEATMAP": {
      const people = metrics.WORKLOAD_HEATMAP.people;
      return (
        <div className="space-y-2">
          {people.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">No capacity / team allocation data.</p>
          ) : (
            people.map((p) => (
              <BarRow
                key={p.name}
                label={`${p.name} (${p.band})`}
                pct={Math.min(150, p.utilizationPct)}
                tone={p.band === "over" ? "red" : p.band === "high" ? "amber" : "brand"}
              />
            ))
          )}
        </div>
      );
    }
    case "VELOCITY": {
      const series = metrics.VELOCITY.series;
      return (
        <div className="space-y-2">
          <SparkBars values={series.map((s) => s.completed)} labels={series.map((s) => s.week)} />
          <p className="text-xs text-[var(--muted)]">Issues completed per week</p>
        </div>
      );
    }
    default:
      return <p className="text-sm text-[var(--muted)]">Unknown widget.</p>;
  }
}
