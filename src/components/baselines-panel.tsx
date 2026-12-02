"use client";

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
import { BASELINE_KINDS } from "@/lib/pmbok";

type Baseline = {
  id: string;
  kind: string;
  name: string;
  locked: boolean;
  lockedAt: string | null;
  notes: string | null;
  createdAt: string;
};

type BaselinesPanelProps = {
  projectId: string;
  initialBaselines: Baseline[];
};

export function BaselinesPanel({ projectId, initialBaselines }: BaselinesPanelProps) {
  const router = useRouter();
  const [baselines, setBaselines] = useState(initialBaselines);
  const [kind, setKind] = useState<(typeof BASELINE_KINDS)[number]>("SCOPE");
  const [name, setName] = useState("");
  const [lock, setLock] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onCreate(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/projects/${projectId}/baselines`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, name, lock }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Failed to create baseline");
        return;
      }
      setBaselines((current) => [data, ...current]);
      setName("");
      setLock(false);
      router.refresh();
    } catch {
      setError("Network error");
    } finally {
      setPending(false);
    }
  }

  async function onLock(id: string) {
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/projects/${projectId}/baselines/${id}/lock`, {
        method: "POST",
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Failed to lock");
        return;
      }
      setBaselines((current) =>
        current.map((item) => (item.id === id ? data : item)),
      );
      router.refresh();
    } catch {
      setError("Network error");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold text-[var(--foreground)]">
          Baselines (v1 snapshots)
        </h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Capture scope, schedule, or cost snapshots. Locking a scope baseline enables the
          scope-creep guard on new WBS items.
        </p>
      </div>
      <form
        onSubmit={onCreate}
        className="grid gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 md:grid-cols-3"
      >
        <div>
          <FieldLabel htmlFor="bl-kind">Kind</FieldLabel>
          <TextSelect
            id="bl-kind"
            value={kind}
            onChange={(event) =>
              setKind(event.target.value as (typeof BASELINE_KINDS)[number])
            }
          >
            {BASELINE_KINDS.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </TextSelect>
        </div>
        <div>
          <FieldLabel htmlFor="bl-name">Name</FieldLabel>
          <TextInput
            id="bl-name"
            value={name}
            required
            placeholder="e.g. Scope baseline v1"
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <div className="flex items-end gap-3">
          <label className="flex items-center gap-2 text-sm text-[var(--foreground)]">
            <input
              type="checkbox"
              checked={lock}
              onChange={(event) => setLock(event.target.checked)}
            />
            Lock now
          </label>
          <PrimaryButton type="submit" disabled={pending}>
            Snapshot
          </PrimaryButton>
        </div>
      </form>
      <FormError message={error} />
      <ul className="space-y-2">
        {baselines.length === 0 ? (
          <li className="text-sm text-[var(--muted)]">No baselines yet.</li>
        ) : (
          baselines.map((baseline) => (
            <li
              key={baseline.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm"
            >
              <div>
                <span className="font-medium text-[var(--foreground)]">{baseline.name}</span>
                <span className="text-[var(--muted)]">
                  {" "}
                  · {baseline.kind} · {baseline.locked ? "Locked" : "Unlocked"}
                </span>
              </div>
              {!baseline.locked ? (
                <SecondaryButton
                  type="button"
                  disabled={pending}
                  onClick={() => onLock(baseline.id)}
                >
                  Lock
                </SecondaryButton>
              ) : null}
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
