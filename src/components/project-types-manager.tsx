"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  DangerButton,
  FieldLabel,
  FormError,
  PrimaryButton,
  TextInput,
  TextSelect,
  TextTextarea,
} from "@/components/form-controls";
import {
  PROJECT_MAIN_REF_KINDS,
  projectMainRefKindLabels,
  type ProjectMainRefKindValue,
} from "@/lib/stakeholders";

export type ProjectTypeRow = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  mainRefKind: ProjectMainRefKindValue;
  sortOrder: number;
  _count: { projects: number };
};

type ProjectTypesManagerProps = {
  initialTypes: ProjectTypeRow[];
};

export function ProjectTypesManager({ initialTypes }: ProjectTypesManagerProps) {
  const router = useRouter();
  const [types, setTypes] = useState(initialTypes);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [mainRefKind, setMainRefKind] = useState<ProjectMainRefKindValue>("ORGANISATION");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onCreate(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/project-types", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description, mainRefKind }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Failed to create project type");
        return;
      }
      setTypes((current) => [
        ...current,
        { ...data, _count: { projects: 0 } },
      ].sort((a, b) => a.sortOrder - b.sortOrder || a.name.localeCompare(b.name)));
      setName("");
      setDescription("");
      router.refresh();
    } catch {
      setError("Network error while creating project type");
    } finally {
      setPending(false);
    }
  }

  async function onDelete(id: string) {
    if (!window.confirm("Delete this project type?")) return;
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/project-types/${id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Failed to delete project type");
        return;
      }
      setTypes((current) => current.filter((type) => type.id !== id));
      router.refresh();
    } catch {
      setError("Network error while deleting project type");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={onCreate}
        className="space-y-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5"
      >
        <h2 className="text-lg font-semibold text-[var(--foreground)]">Add project type</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <FieldLabel htmlFor="pt-name">Name</FieldLabel>
            <TextInput
              id="pt-name"
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Research"
            />
          </div>
          <div>
            <FieldLabel htmlFor="pt-ref">Main reference</FieldLabel>
            <TextSelect
              id="pt-ref"
              value={mainRefKind}
              onChange={(event) =>
                setMainRefKind(event.target.value as ProjectMainRefKindValue)
              }
            >
              {PROJECT_MAIN_REF_KINDS.map((value) => (
                <option key={value} value={value}>
                  {projectMainRefKindLabels[value]}
                </option>
              ))}
            </TextSelect>
          </div>
        </div>
        <div>
          <FieldLabel htmlFor="pt-description">Description</FieldLabel>
          <TextTextarea
            id="pt-description"
            rows={2}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </div>
        <FormError message={error} />
        <PrimaryButton type="submit" disabled={pending}>
          {pending ? "Saving…" : "Add type"}
        </PrimaryButton>
      </form>

      <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)]">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-[var(--border)] bg-[var(--surface-hover)] text-[var(--muted)]">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Main reference</th>
              <th className="px-4 py-3 font-medium">Projects</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {types.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-[var(--muted)]">
                  No project types yet.
                </td>
              </tr>
            ) : (
              types.map((type) => (
                <tr key={type.id} className="border-b border-[var(--border)] last:border-0">
                  <td className="px-4 py-3">
                    <div className="font-medium text-[var(--foreground)]">{type.name}</div>
                    <div className="text-xs text-[var(--muted)]">{type.slug}</div>
                    {type.description ? (
                      <div className="mt-0.5 text-[var(--muted)]">{type.description}</div>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 text-[var(--muted)]">
                    {projectMainRefKindLabels[type.mainRefKind]}
                  </td>
                  <td className="px-4 py-3 text-[var(--muted)]">{type._count.projects}</td>
                  <td className="px-4 py-3">
                    <DangerButton
                      type="button"
                      disabled={pending || type._count.projects > 0}
                      onClick={() => onDelete(type.id)}
                    >
                      Delete
                    </DangerButton>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
