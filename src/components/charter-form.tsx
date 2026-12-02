"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  FieldLabel,
  FormError,
  PrimaryButton,
  TextInput,
  TextTextarea,
} from "@/components/form-controls";

type CharterValues = {
  purpose: string;
  objectives: string;
  successCriteria: string;
  highLevelScope: string;
  assumptions: string;
  constraints: string;
  sponsorName: string;
  approvedAt: string;
};

type CharterFormProps = {
  projectId: string;
  initial: CharterValues | null;
};

const empty: CharterValues = {
  purpose: "",
  objectives: "",
  successCriteria: "",
  highLevelScope: "",
  assumptions: "",
  constraints: "",
  sponsorName: "",
  approvedAt: "",
};

export function CharterForm({ projectId, initial }: CharterFormProps) {
  const router = useRouter();
  const [values, setValues] = useState<CharterValues>(initial ?? empty);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/projects/${projectId}/charter`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...values,
          approvedAt: values.approvedAt
            ? new Date(values.approvedAt).toISOString()
            : null,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Save failed");
        return;
      }
      router.refresh();
    } catch {
      setError("Network error");
    } finally {
      setPending(false);
    }
  }

  function field(
    key: keyof CharterValues,
    label: string,
    textarea = false,
  ) {
    return (
      <div className={textarea ? "md:col-span-2" : undefined}>
        <FieldLabel htmlFor={`charter-${key}`}>{label}</FieldLabel>
        {textarea ? (
          <TextTextarea
            id={`charter-${key}`}
            rows={3}
            value={values[key]}
            onChange={(event) =>
              setValues((current) => ({ ...current, [key]: event.target.value }))
            }
          />
        ) : (
          <TextInput
            id={`charter-${key}`}
            type={key === "approvedAt" ? "datetime-local" : "text"}
            value={values[key]}
            onChange={(event) =>
              setValues((current) => ({ ...current, [key]: event.target.value }))
            }
          />
        )}
      </div>
    );
  }

  return (
    <form
      onSubmit={onSubmit}
      className="grid gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 md:grid-cols-2"
    >
      <h2 className="md:col-span-2 text-xl font-semibold text-[var(--foreground)]">
        Project charter
      </h2>
      {field("purpose", "Purpose / justification", true)}
      {field("objectives", "Objectives", true)}
      {field("successCriteria", "Success criteria", true)}
      {field("highLevelScope", "High-level scope", true)}
      {field("assumptions", "Assumptions", true)}
      {field("constraints", "Constraints", true)}
      {field("sponsorName", "Sponsor")}
      {field("approvedAt", "Approved at")}
      <div className="md:col-span-2">
        <FormError message={error} />
        <PrimaryButton type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save charter"}
        </PrimaryButton>
      </div>
    </form>
  );
}
