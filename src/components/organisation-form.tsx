"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  DangerButton,
  FieldLabel,
  FormError,
  PrimaryButton,
  SecondaryButton,
  TextInput,
  TextTextarea,
} from "@/components/form-controls";

export type OrganisationFormValues = {
  name: string;
  description: string;
  website: string;
  tagIds: string[];
};

type TagOption = { id: string; name: string };

type OrganisationFormProps = {
  mode: "create" | "edit";
  organisationId?: string;
  tags: TagOption[];
  initialValues?: OrganisationFormValues;
};

const emptyValues: OrganisationFormValues = {
  name: "",
  description: "",
  website: "",
  tagIds: [],
};

export function OrganisationForm({
  mode,
  organisationId,
  tags,
  initialValues = emptyValues,
}: OrganisationFormProps) {
  const router = useRouter();
  const [values, setValues] = useState(initialValues);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function toggleTag(tagId: string) {
    setValues((current) => {
      const has = current.tagIds.includes(tagId);
      return {
        ...current,
        tagIds: has
          ? current.tagIds.filter((id) => id !== tagId)
          : [...current.tagIds, tagId],
      };
    });
  }

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);

    try {
      const response = await fetch(
        mode === "create" ? "/api/organisations" : `/api/organisations/${organisationId}`,
        {
          method: mode === "create" ? "POST" : "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(values),
        },
      );
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Save failed");
        return;
      }
      router.push("/organisations");
      router.refresh();
    } catch {
      setError("Network error while saving organisation");
    } finally {
      setPending(false);
    }
  }

  async function onDelete() {
    if (!organisationId) return;
    if (
      !window.confirm(
        "Delete this organisation? Linked stakeholders will keep their records but lose the organisation link.",
      )
    ) {
      return;
    }
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/organisations/${organisationId}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Delete failed");
        return;
      }
      router.push("/organisations");
      router.refresh();
    } catch {
      setError("Network error while deleting organisation");
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="mx-auto max-w-xl space-y-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5"
    >
      <div>
        <FieldLabel htmlFor="org-name">Name</FieldLabel>
        <TextInput
          id="org-name"
          required
          value={values.name}
          onChange={(event) => setValues((current) => ({ ...current, name: event.target.value }))}
        />
      </div>
      <div>
        <FieldLabel htmlFor="org-website">Website</FieldLabel>
        <TextInput
          id="org-website"
          placeholder="https://example.com"
          value={values.website}
          onChange={(event) =>
            setValues((current) => ({ ...current, website: event.target.value }))
          }
        />
      </div>
      <div>
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="block text-sm font-medium text-[var(--foreground)]">Type tags</span>
          <Link href="/organisations/tags" className="text-xs text-[var(--brand)] hover:underline">
            Manage tags
          </Link>
        </div>
        {tags.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">
            No tags yet.{" "}
            <Link href="/organisations/tags" className="text-[var(--brand)] hover:underline">
              Add organisation type tags
            </Link>
            .
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => {
              const checked = values.tagIds.includes(tag.id);
              return (
                <label
                  key={tag.id}
                  className={`cursor-pointer rounded-md border px-3 py-1.5 text-sm ${
                    checked
                      ? "border-[var(--brand)] bg-[var(--brand)]/10 text-[var(--foreground)]"
                      : "border-[var(--border)] text-[var(--muted)] hover:bg-[var(--surface-hover)]"
                  }`}
                >
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={checked}
                    onChange={() => toggleTag(tag.id)}
                  />
                  {tag.name}
                </label>
              );
            })}
          </div>
        )}
      </div>
      <div>
        <FieldLabel htmlFor="org-description">Description</FieldLabel>
        <TextTextarea
          id="org-description"
          rows={4}
          value={values.description}
          onChange={(event) =>
            setValues((current) => ({ ...current, description: event.target.value }))
          }
        />
      </div>
      <FormError message={error} />
      <div className="flex flex-wrap gap-2">
        <PrimaryButton type="submit" disabled={pending}>
          {pending ? "Saving…" : mode === "create" ? "Create organisation" : "Save changes"}
        </PrimaryButton>
        <SecondaryButton
          type="button"
          disabled={pending}
          onClick={() => router.push("/organisations")}
        >
          Cancel
        </SecondaryButton>
        {mode === "edit" ? (
          <DangerButton type="button" disabled={pending} onClick={onDelete}>
            Delete
          </DangerButton>
        ) : null}
      </div>
    </form>
  );
}
