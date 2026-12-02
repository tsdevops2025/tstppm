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

type Skill = { id: string; name: string; description: string | null };

export function SkillsManager({ initialSkills }: { initialSkills: Skill[] }) {
  const router = useRouter();
  const [skills, setSkills] = useState(initialSkills);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onCreate(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/skills", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Create failed");
        return;
      }
      setSkills((current) => [...current, data].sort((a, b) => a.name.localeCompare(b.name)));
      setName("");
      setDescription("");
      router.refresh();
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
      const response = await fetch(`/api/skills/${id}`, { method: "DELETE" });
      if (!response.ok) {
        const data = await response.json();
        setError(data.error ?? "Delete failed");
        return;
      }
      setSkills((current) => current.filter((skill) => skill.id !== id));
      router.refresh();
    } catch {
      setError("Network error");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={onCreate}
        className="grid gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4"
      >
        <div>
          <FieldLabel htmlFor="skill-name">Name</FieldLabel>
          <TextInput
            id="skill-name"
            value={name}
            required
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <div>
          <FieldLabel htmlFor="skill-desc">Description</FieldLabel>
          <TextTextarea
            id="skill-desc"
            rows={2}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </div>
        <FormError message={error} />
        <PrimaryButton type="submit" disabled={pending}>
          Add skill
        </PrimaryButton>
      </form>

      <ul className="space-y-2">
        {skills.map((skill) => (
          <li
            key={skill.id}
            className="flex items-start justify-between gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-3"
          >
            <div>
              <div className="font-medium text-[var(--foreground)]">{skill.name}</div>
              {skill.description ? (
                <div className="text-sm text-[var(--muted)]">{skill.description}</div>
              ) : null}
            </div>
            <DangerButton type="button" disabled={pending} onClick={() => onDelete(skill.id)}>
              Delete
            </DangerButton>
          </li>
        ))}
      </ul>
    </div>
  );
}
