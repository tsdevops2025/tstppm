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

export type RegisterField = {
  name: string;
  label: string;
  type?: "text" | "textarea" | "number" | "select" | "datetime";
  required?: boolean;
  options?: { value: string; label: string }[];
  placeholder?: string;
};

type RegisterPanelProps = {
  projectId: string;
  kind: string;
  title: string;
  description?: string;
  fields: RegisterField[];
  initialItems: Record<string, unknown>[];
  columns: { key: string; label: string; render?: (item: Record<string, unknown>) => React.ReactNode }[];
  createPath?: string;
  /** Extra actions per row */
  rowActions?: (item: Record<string, unknown>, refresh: () => void) => React.ReactNode;
};

function defaultValue(field: RegisterField): string {
  if (field.type === "select" && field.options?.[0]) return field.options[0].value;
  if (field.type === "number") return "0";
  return "";
}

export function RegisterPanel({
  projectId,
  kind,
  title,
  description,
  fields,
  initialItems,
  columns,
  createPath,
  rowActions,
}: RegisterPanelProps) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [form, setForm] = useState<Record<string, string>>(() =>
    Object.fromEntries(fields.map((field) => [field.name, defaultValue(field)])),
  );
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const endpoint =
    createPath ?? `/api/projects/${projectId}/registers/${kind}`;

  function refresh() {
    router.refresh();
  }

  async function onCreate(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const body: Record<string, unknown> = {};
      for (const field of fields) {
        const raw = form[field.name] ?? "";
        if (field.type === "number") {
          body[field.name] = raw === "" ? null : Number(raw);
        } else if (field.type === "datetime") {
          body[field.name] = raw ? new Date(raw).toISOString() : null;
        } else {
          body[field.name] = raw || null;
        }
      }
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Create failed");
        return;
      }
      setItems((current) => [data, ...current]);
      setForm(Object.fromEntries(fields.map((field) => [field.name, defaultValue(field)])));
      refresh();
    } catch {
      setError("Network error");
    } finally {
      setPending(false);
    }
  }

  async function onDelete(id: string) {
    setPending(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/projects/${projectId}/registers/${kind}/${id}`,
        { method: "DELETE" },
      );
      if (!response.ok) {
        const data = await response.json();
        setError(data.error ?? "Delete failed");
        return;
      }
      setItems((current) => current.filter((item) => item.id !== id));
      refresh();
    } catch {
      setError("Network error");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-[var(--foreground)]">{title}</h2>
        {description ? (
          <p className="mt-1 text-sm text-[var(--muted)]">{description}</p>
        ) : null}
      </div>

      <form
        onSubmit={onCreate}
        className="grid gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 md:grid-cols-2"
      >
        {fields.map((field) => (
          <div
            key={field.name}
            className={field.type === "textarea" ? "md:col-span-2" : undefined}
          >
            <FieldLabel htmlFor={`${kind}-${field.name}`}>{field.label}</FieldLabel>
            {field.type === "textarea" ? (
              <TextTextarea
                id={`${kind}-${field.name}`}
                rows={3}
                value={form[field.name] ?? ""}
                required={field.required}
                placeholder={field.placeholder}
                onChange={(event) =>
                  setForm((current) => ({ ...current, [field.name]: event.target.value }))
                }
              />
            ) : field.type === "select" ? (
              <TextSelect
                id={`${kind}-${field.name}`}
                value={form[field.name] ?? ""}
                required={field.required}
                onChange={(event) =>
                  setForm((current) => ({ ...current, [field.name]: event.target.value }))
                }
              >
                {field.options?.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </TextSelect>
            ) : (
              <TextInput
                id={`${kind}-${field.name}`}
                type={
                  field.type === "number"
                    ? "number"
                    : field.type === "datetime"
                      ? "datetime-local"
                      : "text"
                }
                value={form[field.name] ?? ""}
                required={field.required}
                placeholder={field.placeholder}
                step={field.type === "number" ? "any" : undefined}
                onChange={(event) =>
                  setForm((current) => ({ ...current, [field.name]: event.target.value }))
                }
              />
            )}
          </div>
        ))}
        <div className="md:col-span-2">
          <FormError message={error} />
          <PrimaryButton type="submit" disabled={pending}>
            {pending ? "Saving…" : "Add"}
          </PrimaryButton>
        </div>
      </form>

      <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)]">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-[var(--border)] bg-[var(--surface-hover)] text-[var(--muted)]">
            <tr>
              {columns.map((column) => (
                <th key={column.key} className="px-4 py-3 font-medium">
                  {column.label}
                </th>
              ))}
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length + 1}
                  className="px-4 py-8 text-center text-[var(--muted)]"
                >
                  No entries yet.
                </td>
              </tr>
            ) : (
              items.map((item) => (
                <tr key={String(item.id)} className="border-b border-[var(--border)] last:border-0">
                  {columns.map((column) => (
                    <td key={column.key} className="px-4 py-3 align-top text-[var(--foreground)]">
                      {column.render
                        ? column.render(item)
                        : String(item[column.key] ?? "—")}
                    </td>
                  ))}
                  <td className="px-4 py-3 align-top">
                    <div className="flex flex-col gap-2">
                      {rowActions?.(item, refresh)}
                      <DangerButton
                        type="button"
                        disabled={pending}
                        onClick={() => onDelete(String(item.id))}
                      >
                        Delete
                      </DangerButton>
                    </div>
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
