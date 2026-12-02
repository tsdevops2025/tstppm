"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  DangerButton,
  FieldLabel,
  FormError,
  PrimaryButton,
  TextInput,
  TextTextarea,
} from "@/components/form-controls";

export type OrganisationTagRow = {
  id: string;
  name: string;
  description: string | null;
  _count: { organisations: number };
};

type OrganisationTagsManagerProps = {
  initialTags: OrganisationTagRow[];
};

export function OrganisationTagsManager({ initialTags }: OrganisationTagsManagerProps) {
  const router = useRouter();
  const [tags, setTags] = useState(initialTags);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onCreate(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/organisation-tags", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Failed to create tag");
        return;
      }
      setTags((current) =>
        [...current, { ...data, _count: { organisations: 0 } }].sort((a, b) =>
          a.name.localeCompare(b.name),
        ),
      );
      setName("");
      setDescription("");
      router.refresh();
    } catch {
      setError("Network error while creating tag");
    } finally {
      setPending(false);
    }
  }

  async function onDelete(id: string) {
    if (!window.confirm("Delete this organisation type tag?")) return;
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/organisation-tags/${id}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Failed to delete tag");
        return;
      }
      setTags((current) => current.filter((tag) => tag.id !== id));
      router.refresh();
    } catch {
      setError("Network error while deleting tag");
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
        <h2 className="text-lg font-semibold text-[var(--foreground)]">Add type tag</h2>
        <div>
          <FieldLabel htmlFor="tag-name">Name</FieldLabel>
          <TextInput
            id="tag-name"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="e.g. Government"
          />
        </div>
        <div>
          <FieldLabel htmlFor="tag-description">Description</FieldLabel>
          <TextTextarea
            id="tag-description"
            rows={2}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </div>
        <FormError message={error} />
        <PrimaryButton type="submit" disabled={pending}>
          {pending ? "Saving…" : "Add tag"}
        </PrimaryButton>
      </form>

      <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)]">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-[var(--border)] bg-[var(--surface-hover)] text-[var(--muted)]">
            <tr>
              <th className="px-4 py-3 font-medium">Name</th>
              <th className="px-4 py-3 font-medium">Organisations</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {tags.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center text-[var(--muted)]">
                  No organisation type tags yet.
                </td>
              </tr>
            ) : (
              tags.map((tag) => (
                <tr key={tag.id} className="border-b border-[var(--border)] last:border-0">
                  <td className="px-4 py-3">
                    <div className="font-medium text-[var(--foreground)]">{tag.name}</div>
                    {tag.description ? (
                      <div className="text-[var(--muted)]">{tag.description}</div>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 text-[var(--muted)]">{tag._count.organisations}</td>
                  <td className="px-4 py-3">
                    <DangerButton
                      type="button"
                      disabled={pending}
                      onClick={() => onDelete(tag.id)}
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
