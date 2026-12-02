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

type ChecklistItem = { id: string; text: string; done: boolean; sortOrder: number };
type Checklist = {
  id: string;
  name: string;
  description: string | null;
  items: ChecklistItem[];
};

type DodPanelProps = {
  projectId: string;
  initialChecklists: Checklist[];
};

export function DodPanel({ projectId, initialChecklists }: DodPanelProps) {
  const router = useRouter();
  const [checklists, setChecklists] = useState(initialChecklists);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [itemsText, setItemsText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onCreate(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const items = itemsText
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean)
        .map((text) => ({ text }));
      const response = await fetch(`/api/projects/${projectId}/dod`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, description, items }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Create failed");
        return;
      }
      setChecklists((current) => [...current, data]);
      setName("");
      setDescription("");
      setItemsText("");
      router.refresh();
    } catch {
      setError("Network error");
    } finally {
      setPending(false);
    }
  }

  async function toggleItem(checklistId: string, itemId: string, done: boolean) {
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/projects/${projectId}/dod/${checklistId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId, done }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Update failed");
        return;
      }
      setChecklists((current) =>
        current.map((list) => (list.id === checklistId ? data : list)),
      );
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
      const response = await fetch(`/api/projects/${projectId}/dod/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const data = await response.json();
        setError(data.error ?? "Delete failed");
        return;
      }
      setChecklists((current) => current.filter((list) => list.id !== id));
      router.refresh();
    } catch {
      setError("Network error");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-[var(--foreground)]">
          Definition of Done checklists
        </h2>
      </div>
      <form
        onSubmit={onCreate}
        className="grid gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4"
      >
        <div>
          <FieldLabel htmlFor="dod-name">Checklist name</FieldLabel>
          <TextInput
            id="dod-name"
            value={name}
            required
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <div>
          <FieldLabel htmlFor="dod-desc">Description</FieldLabel>
          <TextInput
            id="dod-desc"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </div>
        <div>
          <FieldLabel htmlFor="dod-items">Items (one per line)</FieldLabel>
          <TextTextarea
            id="dod-items"
            rows={4}
            value={itemsText}
            placeholder={"Code reviewed\nTests passing\nDocs updated"}
            onChange={(event) => setItemsText(event.target.value)}
          />
        </div>
        <FormError message={error} />
        <PrimaryButton type="submit" disabled={pending}>
          Create checklist
        </PrimaryButton>
      </form>

      <div className="space-y-4">
        {checklists.map((list) => (
          <div
            key={list.id}
            className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4"
          >
            <div className="mb-3 flex items-start justify-between gap-2">
              <div>
                <h3 className="font-semibold text-[var(--foreground)]">{list.name}</h3>
                {list.description ? (
                  <p className="text-sm text-[var(--muted)]">{list.description}</p>
                ) : null}
              </div>
              <DangerButton type="button" disabled={pending} onClick={() => onDelete(list.id)}>
                Delete
              </DangerButton>
            </div>
            <ul className="space-y-2">
              {list.items.map((item) => (
                <li key={item.id} className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    checked={item.done}
                    disabled={pending}
                    onChange={(event) =>
                      toggleItem(list.id, item.id, event.target.checked)
                    }
                  />
                  <span
                    className={
                      item.done
                        ? "text-[var(--muted)] line-through"
                        : "text-[var(--foreground)]"
                    }
                  >
                    {item.text}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}
