import type { ScheduleEventType } from "@/lib/schedule/types";

export const EVENT_TYPE_META: Record<
  ScheduleEventType,
  { label: string; color: string; icon: string }
> = {
  wbs: { label: "WBS", color: "#0f6e56", icon: "▣" },
  milestone: { label: "Milestone", color: "#1f4b7a", icon: "◆" },
  meeting: { label: "Meeting", color: "#7a4b1f", icon: "◎" },
  risk: { label: "Risk due", color: "#8a2f2f", icon: "⚠" },
  issue_log: { label: "Issue due", color: "#9a4a16", icon: "!" },
  procurement: { label: "Procurement", color: "#4a3f7a", icon: "▢" },
  task: { label: "Task", color: "#2f6b8a", icon: "●" },
};

export function formatDay(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("en-LK", {
    timeZone: "Asia/Colombo",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function toInputDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function fromInputDate(value: string): string | null {
  if (!value) return null;
  return new Date(`${value}T00:00:00.000Z`).toISOString();
}

export function startOfDayUtc(d: Date): Date {
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

export function addDaysUtc(d: Date, n: number): Date {
  const next = new Date(d.getTime());
  next.setUTCDate(next.getUTCDate() + n);
  return next;
}

export function daysBetween(a: Date, b: Date): number {
  return Math.round((b.getTime() - a.getTime()) / (24 * 60 * 60 * 1000));
}
