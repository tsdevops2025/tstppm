"use client";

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
};

type OrganisationFormProps = {
  mode: "create" | "edit";
  organisationId?: string;
  initialValues?: OrganisationFormValues;
};

const emptyValues: OrganisationFormValues = {
  name: "",
  description: "",
  website: "",
};

export function OrganisationForm({
  mode,
  organisationId,
  initialValues = emptyValues,
}: OrganisationFormProps) {
  const router = useRouter();
  const [values, setValues] = useState(initialValues);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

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
    if (!window.confirm("Delete this organisation? Linked stakeholders will keep their records but lose the organisation link.")) {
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
    <form onSubmit={onSubmit} className="mx-auto max-w-xl space-y-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5">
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
          onChange={(event) => setValues((current) => ({ ...current, website: event.target.value }))}
        />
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
        <SecondaryButton type="button" disabled={pending} onClick={() => router.push("/organisations")}>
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
