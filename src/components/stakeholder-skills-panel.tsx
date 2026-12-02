"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  DangerButton,
  FieldLabel,
  FormError,
  PrimaryButton,
  TextInput,
  TextSelect,
} from "@/components/form-controls";

type Skill = { id: string; name: string };
type Link = {
  id: string;
  level: string | null;
  notes: string | null;
  skill: Skill;
};

type StakeholderSkillsPanelProps = {
  stakeholderId: string;
  initialLinks: Link[];
  allSkills: Skill[];
};

export function StakeholderSkillsPanel({
  stakeholderId,
  initialLinks,
  allSkills,
}: StakeholderSkillsPanelProps) {
  const router = useRouter();
  const [links, setLinks] = useState(initialLinks);
  const [skillId, setSkillId] = useState("");
  const [level, setLevel] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const available = useMemo(() => {
    const used = new Set(links.map((link) => link.skill.id));
    return allSkills.filter((skill) => !used.has(skill.id));
  }, [allSkills, links]);

  async function onAdd(event: React.FormEvent) {
    event.preventDefault();
    if (!skillId) {
      setError("Select a skill");
      return;
    }
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/stakeholders/${stakeholderId}/skills`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ skillId, level }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Failed to add skill");
        return;
      }
      setLinks((current) => [...current, data]);
      setSkillId("");
      setLevel("");
      router.refresh();
    } catch {
      setError("Network error");
    } finally {
      setPending(false);
    }
  }

  async function onDelete(linkId: string) {
    setPending(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/stakeholders/${stakeholderId}/skills/${linkId}`,
        { method: "DELETE" },
      );
      if (!response.ok) {
        const data = await response.json();
        setError(data.error ?? "Delete failed");
        return;
      }
      setLinks((current) => current.filter((link) => link.id !== linkId));
      router.refresh();
    } catch {
      setError("Network error");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="mt-8 space-y-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
      <div>
        <h2 className="text-lg font-semibold text-[var(--foreground)]">Team skills</h2>
        <p className="text-sm text-[var(--muted)]">
          Skills on this stakeholder attach to a project when they join a team.
        </p>
      </div>
      <form onSubmit={onAdd} className="grid gap-3 md:grid-cols-3">
        <div>
          <FieldLabel htmlFor="skill">Skill</FieldLabel>
          <TextSelect
            id="skill"
            value={skillId}
            onChange={(event) => setSkillId(event.target.value)}
          >
            <option value="">Select skill</option>
            {available.map((skill) => (
              <option key={skill.id} value={skill.id}>
                {skill.name}
              </option>
            ))}
          </TextSelect>
        </div>
        <div>
          <FieldLabel htmlFor="level">Level</FieldLabel>
          <TextInput
            id="level"
            value={level}
            placeholder="e.g. expert"
            onChange={(event) => setLevel(event.target.value)}
          />
        </div>
        <div className="flex items-end">
          <PrimaryButton type="submit" disabled={pending}>
            Add skill
          </PrimaryButton>
        </div>
      </form>
      <FormError message={error} />
      <ul className="space-y-2">
        {links.length === 0 ? (
          <li className="text-sm text-[var(--muted)]">No skills yet.</li>
        ) : (
          links.map((link) => (
            <li
              key={link.id}
              className="flex items-center justify-between gap-2 border-t border-[var(--border)] pt-2 text-sm"
            >
              <span>
                <span className="font-medium text-[var(--foreground)]">{link.skill.name}</span>
                {link.level ? (
                  <span className="text-[var(--muted)]"> · {link.level}</span>
                ) : null}
              </span>
              <DangerButton
                type="button"
                disabled={pending}
                onClick={() => onDelete(link.id)}
              >
                Remove
              </DangerButton>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
