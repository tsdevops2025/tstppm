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
  TextSelect,
  TextTextarea,
} from "@/components/form-controls";
import {
  STAKEHOLDER_CLASSIFICATIONS,
  stakeholderClassificationLabels,
  type StakeholderClassificationValue,
} from "@/lib/stakeholders";

export type StakeholderFormValues = {
  name: string;
  email: string;
  phone: string;
  title: string;
  notes: string;
  classification: StakeholderClassificationValue;
  organisationId: string;
};

type OrganisationOption = { id: string; name: string };

type StakeholderFormProps = {
  mode: "create" | "edit";
  stakeholderId?: string;
  organisations: OrganisationOption[];
  initialValues?: StakeholderFormValues;
};

const emptyValues: StakeholderFormValues = {
  name: "",
  email: "",
  phone: "",
  title: "",
  notes: "",
  classification: "EXTERNAL",
  organisationId: "",
};

export function StakeholderForm({
  mode,
  stakeholderId,
  organisations,
  initialValues = emptyValues,
}: StakeholderFormProps) {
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
        mode === "create" ? "/api/stakeholders" : `/api/stakeholders/${stakeholderId}`,
        {
          method: mode === "create" ? "POST" : "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...values,
            organisationId: values.organisationId || null,
          }),
        },
      );
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Save failed");
        return;
      }
      router.push("/stakeholders");
      router.refresh();
    } catch {
      setError("Network error while saving stakeholder");
    } finally {
      setPending(false);
    }
  }

  async function onDelete() {
    if (!stakeholderId) return;
    if (!window.confirm("Delete this stakeholder and remove them from all projects?")) {
      return;
    }
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/stakeholders/${stakeholderId}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Delete failed");
        return;
      }
      router.push("/stakeholders");
      router.refresh();
    } catch {
      setError("Network error while deleting stakeholder");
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
        <FieldLabel htmlFor="sh-name">Name</FieldLabel>
        <TextInput
          id="sh-name"
          required
          value={values.name}
          onChange={(event) => setValues((current) => ({ ...current, name: event.target.value }))}
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <FieldLabel htmlFor="sh-email">Email</FieldLabel>
          <TextInput
            id="sh-email"
            type="email"
            value={values.email}
            onChange={(event) =>
              setValues((current) => ({ ...current, email: event.target.value }))
            }
          />
        </div>
        <div>
          <FieldLabel htmlFor="sh-phone">Phone</FieldLabel>
          <TextInput
            id="sh-phone"
            value={values.phone}
            onChange={(event) =>
              setValues((current) => ({ ...current, phone: event.target.value }))
            }
          />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <FieldLabel htmlFor="sh-title">Job title</FieldLabel>
          <TextInput
            id="sh-title"
            value={values.title}
            onChange={(event) =>
              setValues((current) => ({ ...current, title: event.target.value }))
            }
          />
        </div>
        <div>
          <FieldLabel htmlFor="sh-classification">Classification</FieldLabel>
          <TextSelect
            id="sh-classification"
            value={values.classification}
            onChange={(event) =>
              setValues((current) => ({
                ...current,
                classification: event.target.value as StakeholderClassificationValue,
              }))
            }
          >
            {STAKEHOLDER_CLASSIFICATIONS.map((value) => (
              <option key={value} value={value}>
                {stakeholderClassificationLabels[value]}
              </option>
            ))}
          </TextSelect>
        </div>
      </div>
      <div>
        <FieldLabel htmlFor="sh-org">Organisation</FieldLabel>
        <TextSelect
          id="sh-org"
          value={values.organisationId}
          onChange={(event) =>
            setValues((current) => ({ ...current, organisationId: event.target.value }))
          }
        >
          <option value="">No organisation</option>
          {organisations.map((org) => (
            <option key={org.id} value={org.id}>
              {org.name}
            </option>
          ))}
        </TextSelect>
      </div>
      <div>
        <FieldLabel htmlFor="sh-notes">Identification notes</FieldLabel>
        <TextTextarea
          id="sh-notes"
          rows={4}
          value={values.notes}
          onChange={(event) => setValues((current) => ({ ...current, notes: event.target.value }))}
        />
      </div>
      <FormError message={error} />
      <div className="flex flex-wrap gap-2">
        <PrimaryButton type="submit" disabled={pending}>
          {pending ? "Saving…" : mode === "create" ? "Create stakeholder" : "Save changes"}
        </PrimaryButton>
        <SecondaryButton
          type="button"
          disabled={pending}
          onClick={() => router.push("/stakeholders")}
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
