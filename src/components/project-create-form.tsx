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

export function ProjectCreateForm() {
  const router = useRouter();
  const [key, setKey] = useState("");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/projects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key: key.toUpperCase(),
          name,
          description,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Failed to create project");
        return;
      }
      setKey("");
      setName("");
      setDescription("");
      router.refresh();
    } catch {
      setError("Network error while creating project");
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5"
    >
      <h2 className="text-lg font-semibold text-[var(--foreground)]">Create project</h2>
      <p className="text-sm text-[var(--muted)]">
        Minimal create form so you can attach stakeholders before full project management lands.
      </p>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <FieldLabel htmlFor="project-key">Key</FieldLabel>
          <TextInput
            id="project-key"
            required
            placeholder="ALPHA"
            value={key}
            onChange={(event) => setKey(event.target.value.toUpperCase())}
          />
        </div>
        <div>
          <FieldLabel htmlFor="project-name">Name</FieldLabel>
          <TextInput
            id="project-name"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
        </div>
      </div>
      <div>
        <FieldLabel htmlFor="project-description">Description</FieldLabel>
        <TextTextarea
          id="project-description"
          rows={3}
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
      </div>
      <FormError message={error} />
      <PrimaryButton type="submit" disabled={pending}>
        {pending ? "Creating…" : "Create project"}
      </PrimaryButton>
    </form>
  );
}
