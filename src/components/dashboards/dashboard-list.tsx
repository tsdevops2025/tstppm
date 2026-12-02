"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  FieldLabel,
  FormError,
  PrimaryButton,
  SecondaryButton,
  TextInput,
  TextSelect,
} from "@/components/form-controls";
import { ROLE_TEMPLATE_LABELS, type RoleTemplateValue } from "@/lib/dashboards/types";

export type DashboardListItem = {
  id: string;
  name: string;
  description: string | null;
  scope: string;
  roleTemplate: RoleTemplateValue;
  isTemplate: boolean;
  projectId: string | null;
  project?: { id: string; key: string; name: string } | null;
  _count?: { widgets: number; snapshots: number };
};

type ProjectOption = { id: string; key: string; name: string };

type Props = {
  initialDashboards: DashboardListItem[];
  projects: ProjectOption[];
  /** Prefill / lock project when creating from project hub */
  defaultProjectId?: string | null;
  detailBasePath?: string;
};

export function DashboardList({
  initialDashboards,
  projects,
  defaultProjectId,
  detailBasePath = "/dashboards",
}: Props) {
  const router = useRouter();
  const [dashboards, setDashboards] = useState(initialDashboards);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [form, setForm] = useState({
    name: "",
    fromTemplate: "PM" as "EXEC" | "PM" | "TEAM_LEAD" | "",
    projectId: defaultProjectId ?? "",
  });

  async function onCreate(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/dashboards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.name || "Untitled dashboard",
          projectId: form.projectId || null,
          scope: form.projectId ? "PROJECT" : "GLOBAL",
          fromTemplate: form.fromTemplate || undefined,
          roleTemplate: form.fromTemplate || "CUSTOM",
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Create failed");
        return;
      }
      setDashboards((current) => [data, ...current]);
      setForm((current) => ({ ...current, name: "" }));
      router.push(`${detailBasePath}/${data.id}`);
      router.refresh();
    } catch {
      setError("Network error");
    } finally {
      setPending(false);
    }
  }

  async function onDelete(id: string) {
    setError(null);
    const response = await fetch(`/api/dashboards/${id}`, { method: "DELETE" });
    const data = await response.json();
    if (!response.ok) {
      setError(data.error ?? "Delete failed");
      return;
    }
    setDashboards((current) => current.filter((d) => d.id !== id));
    router.refresh();
  }

  const templates = dashboards.filter((d) => d.isTemplate);
  const boards = dashboards.filter((d) => !d.isTemplate);

  return (
    <div className="space-y-10">
      <form
        onSubmit={onCreate}
        className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4"
      >
        <h2 className="text-lg font-semibold">Create dashboard</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Start from a role template (Exec / PM / Team lead) or a blank custom board.
        </p>
        <div className="mt-4 grid gap-3 md:grid-cols-3">
          <div>
            <FieldLabel htmlFor="dash-name">Name</FieldLabel>
            <TextInput
              id="dash-name"
              value={form.name}
              onChange={(e) => setForm((c) => ({ ...c, name: e.target.value }))}
              placeholder="Q1 delivery cockpit"
            />
          </div>
          <div>
            <FieldLabel htmlFor="dash-template">Role template</FieldLabel>
            <TextSelect
              id="dash-template"
              value={form.fromTemplate}
              onChange={(e) =>
                setForm((c) => ({
                  ...c,
                  fromTemplate: e.target.value as typeof form.fromTemplate,
                }))
              }
            >
              <option value="EXEC">Executive</option>
              <option value="PM">Project manager</option>
              <option value="TEAM_LEAD">Team lead</option>
              <option value="">Blank (custom)</option>
            </TextSelect>
          </div>
          <div>
            <FieldLabel htmlFor="dash-project">Project scope</FieldLabel>
            <TextSelect
              id="dash-project"
              value={form.projectId}
              onChange={(e) => setForm((c) => ({ ...c, projectId: e.target.value }))}
              disabled={Boolean(defaultProjectId)}
            >
              <option value="">Portfolio / global roll-up</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.key} — {p.name}
                </option>
              ))}
            </TextSelect>
          </div>
        </div>
        <div className="mt-4">
          <PrimaryButton type="submit" disabled={pending}>
            {pending ? "Creating…" : "Create dashboard"}
          </PrimaryButton>
        </div>
        <FormError message={error} />
      </form>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Role templates</h2>
        <div className="grid gap-3 md:grid-cols-3">
          {templates.map((tpl) => (
            <Link
              key={tpl.id}
              href={`${detailBasePath}/${tpl.id}`}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 transition hover:border-[var(--brand)]"
            >
              <p className="text-xs uppercase tracking-wide text-[var(--brand)]">
                {ROLE_TEMPLATE_LABELS[tpl.roleTemplate]}
              </p>
              <h3 className="mt-1 font-semibold">{tpl.name}</h3>
              <p className="mt-1 text-sm text-[var(--muted)]">{tpl.description}</p>
              <p className="mt-3 text-xs text-[var(--muted)]">
                {tpl._count?.widgets ?? 0} widgets
              </p>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">Your dashboards</h2>
        {boards.length === 0 ? (
          <p className="rounded-lg border border-dashed border-[var(--border)] bg-[var(--surface)] px-4 py-8 text-center text-sm text-[var(--muted)]">
            No custom dashboards yet — create one from a role template above.
          </p>
        ) : (
          <ul className="divide-y divide-[var(--border)] overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)]">
            {boards.map((board) => (
              <li key={board.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div>
                  <Link
                    href={`${detailBasePath}/${board.id}`}
                    className="font-medium text-[var(--brand)] hover:underline"
                  >
                    {board.name}
                  </Link>
                  <p className="text-sm text-[var(--muted)]">
                    {ROLE_TEMPLATE_LABELS[board.roleTemplate]} · {board.scope}
                    {board.project ? ` · ${board.project.key}` : ""}
                    {" · "}
                    {board._count?.widgets ?? 0} widgets
                    {board._count?.snapshots ? ` · ${board._count.snapshots} snapshots` : ""}
                  </p>
                </div>
                <SecondaryButton type="button" onClick={() => void onDelete(board.id)}>
                  Delete
                </SecondaryButton>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
