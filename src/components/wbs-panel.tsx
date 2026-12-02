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
import type { WbsTreeNode } from "@/lib/wbs";

type ChangeRequestOption = { id: string; number: number; title: string; status: string };
type MilestoneOption = { id: string; name: string };

type WbsPanelProps = {
  projectId: string;
  initialTree: WbsTreeNode[];
  scopeLocked: boolean;
  changeRequests: ChangeRequestOption[];
  milestones: MilestoneOption[];
};

function WbsNodeRow({
  node,
  depth,
  onDecompose,
  onDelete,
  onEditDict,
}: {
  node: WbsTreeNode;
  depth: number;
  onDecompose: (parentId: string) => void;
  onDelete: (id: string) => void;
  onEditDict: (node: WbsTreeNode) => void;
}) {
  return (
    <>
      <tr className="border-b border-[var(--border)] last:border-0">
        <td className="px-4 py-3 font-mono text-sm text-[var(--foreground)]">{node.code}</td>
        <td className="px-4 py-3" style={{ paddingLeft: `${16 + depth * 16}px` }}>
          <div className="font-medium text-[var(--foreground)]">{node.name}</div>
          {node.description ? (
            <div className="mt-0.5 text-sm text-[var(--muted)]">{node.description}</div>
          ) : null}
          {node.dictionaryDef || node.acceptanceCriteria ? (
            <div className="mt-1 text-xs text-[var(--muted)]">
              Dictionary filled
              {node.responsibleRole ? ` · ${node.responsibleRole}` : ""}
            </div>
          ) : null}
        </td>
        <td className="px-4 py-3">
          <div className="flex flex-wrap gap-2">
            <SecondaryButton type="button" onClick={() => onDecompose(node.id)}>
              Decompose
            </SecondaryButton>
            <SecondaryButton type="button" onClick={() => onEditDict(node)}>
              Dictionary
            </SecondaryButton>
            <DangerButton type="button" onClick={() => onDelete(node.id)}>
              Delete
            </DangerButton>
          </div>
        </td>
      </tr>
      {node.children.map((child) => (
        <WbsNodeRow
          key={child.id}
          node={child}
          depth={depth + 1}
          onDecompose={onDecompose}
          onDelete={onDelete}
          onEditDict={onEditDict}
        />
      ))}
    </>
  );
}

export function WbsPanel({
  projectId,
  initialTree,
  scopeLocked,
  changeRequests,
  milestones,
}: WbsPanelProps) {
  const router = useRouter();
  const [tree, setTree] = useState(initialTree);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [parentId, setParentId] = useState("");
  const [changeRequestId, setChangeRequestId] = useState("");
  const [milestoneId, setMilestoneId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [editing, setEditing] = useState<WbsTreeNode | null>(null);
  const [dictForm, setDictForm] = useState({
    dictionaryDef: "",
    acceptanceCriteria: "",
    responsibleRole: "",
  });

  async function reloadTree() {
    const response = await fetch(`/api/projects/${projectId}/wbs`);
    const data = await response.json();
    if (response.ok) setTree(data.tree);
    router.refresh();
  }

  async function onCreate(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/projects/${projectId}/wbs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          description,
          parentId: parentId || null,
          changeRequestId: changeRequestId || null,
          milestoneId: milestoneId || null,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Failed to create WBS item");
        return;
      }
      setName("");
      setDescription("");
      setParentId("");
      await reloadTree();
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
      const response = await fetch(`/api/projects/${projectId}/wbs/${id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const data = await response.json();
        setError(data.error ?? "Delete failed");
        return;
      }
      await reloadTree();
    } catch {
      setError("Network error");
    } finally {
      setPending(false);
    }
  }

  async function onSaveDict(event: React.FormEvent) {
    event.preventDefault();
    if (!editing) return;
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/projects/${projectId}/wbs/${editing.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(dictForm),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Update failed");
        return;
      }
      setEditing(null);
      await reloadTree();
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
          Work Breakdown Structure
        </h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Noun-oriented deliverables with hierarchical codes (PMBOK). Decompose into
          sub-deliverables; dictionary fields capture definition and acceptance criteria.
        </p>
        {scopeLocked ? (
          <p className="mt-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
            Scope baseline is locked. New WBS items require a change request.
          </p>
        ) : null}
      </div>

      <form
        onSubmit={onCreate}
        className="grid gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 md:grid-cols-2"
      >
        <div className="md:col-span-2">
          <FieldLabel htmlFor="wbs-name">Deliverable name</FieldLabel>
          <TextInput
            id="wbs-name"
            value={name}
            required
            placeholder="e.g. Customer portal application"
            onChange={(event) => setName(event.target.value)}
          />
        </div>
        <div className="md:col-span-2">
          <FieldLabel htmlFor="wbs-desc">Description</FieldLabel>
          <TextTextarea
            id="wbs-desc"
            rows={2}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </div>
        <div>
          <FieldLabel htmlFor="wbs-parent">Parent (for decompose)</FieldLabel>
          <TextSelect
            id="wbs-parent"
            value={parentId}
            onChange={(event) => setParentId(event.target.value)}
          >
            <option value="">Root level</option>
            {flattenTree(tree).map((item) => (
              <option key={item.id} value={item.id}>
                {item.code} — {item.name}
              </option>
            ))}
          </TextSelect>
        </div>
        <div>
          <FieldLabel htmlFor="wbs-milestone">Link milestone (optional)</FieldLabel>
          <TextSelect
            id="wbs-milestone"
            value={milestoneId}
            onChange={(event) => setMilestoneId(event.target.value)}
          >
            <option value="">None</option>
            {milestones.map((milestone) => (
              <option key={milestone.id} value={milestone.id}>
                {milestone.name}
              </option>
            ))}
          </TextSelect>
        </div>
        {scopeLocked ? (
          <div className="md:col-span-2">
            <FieldLabel htmlFor="wbs-cr">Change request (required)</FieldLabel>
            <TextSelect
              id="wbs-cr"
              value={changeRequestId}
              required
              onChange={(event) => setChangeRequestId(event.target.value)}
            >
              <option value="">Select change request</option>
              {changeRequests.map((cr) => (
                <option key={cr.id} value={cr.id}>
                  CR-{cr.number}: {cr.title} ({cr.status})
                </option>
              ))}
            </TextSelect>
          </div>
        ) : null}
        <div className="md:col-span-2">
          <FormError message={error} />
          <PrimaryButton type="submit" disabled={pending}>
            {pending ? "Saving…" : parentId ? "Add sub-deliverable" : "Add root deliverable"}
          </PrimaryButton>
        </div>
      </form>

      {editing ? (
        <form
          onSubmit={onSaveDict}
          className="space-y-3 rounded-lg border border-[var(--border)] bg-[var(--brand-soft)] p-4"
        >
          <h3 className="font-medium text-[var(--foreground)]">
            WBS dictionary · {editing.code} {editing.name}
          </h3>
          <div>
            <FieldLabel htmlFor="dict-def">Definition</FieldLabel>
            <TextTextarea
              id="dict-def"
              rows={3}
              value={dictForm.dictionaryDef}
              onChange={(event) =>
                setDictForm((current) => ({ ...current, dictionaryDef: event.target.value }))
              }
            />
          </div>
          <div>
            <FieldLabel htmlFor="dict-ac">Acceptance criteria</FieldLabel>
            <TextTextarea
              id="dict-ac"
              rows={3}
              value={dictForm.acceptanceCriteria}
              onChange={(event) =>
                setDictForm((current) => ({
                  ...current,
                  acceptanceCriteria: event.target.value,
                }))
              }
            />
          </div>
          <div>
            <FieldLabel htmlFor="dict-role">Responsible role</FieldLabel>
            <TextInput
              id="dict-role"
              value={dictForm.responsibleRole}
              onChange={(event) =>
                setDictForm((current) => ({
                  ...current,
                  responsibleRole: event.target.value,
                }))
              }
            />
          </div>
          <div className="flex gap-2">
            <PrimaryButton type="submit" disabled={pending}>
              Save dictionary
            </PrimaryButton>
            <SecondaryButton type="button" onClick={() => setEditing(null)}>
              Cancel
            </SecondaryButton>
          </div>
        </form>
      ) : null}

      <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)]">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-[var(--border)] bg-[var(--surface-hover)] text-[var(--muted)]">
            <tr>
              <th className="px-4 py-3 font-medium">Code</th>
              <th className="px-4 py-3 font-medium">Deliverable</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {tree.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-4 py-8 text-center text-[var(--muted)]">
                  No WBS items yet. Add a noun-oriented root deliverable.
                </td>
              </tr>
            ) : (
              tree.map((node) => (
                <WbsNodeRow
                  key={node.id}
                  node={node}
                  depth={0}
                  onDecompose={(id) => setParentId(id)}
                  onDelete={onDelete}
                  onEditDict={(item) => {
                    setEditing(item);
                    setDictForm({
                      dictionaryDef: item.dictionaryDef ?? "",
                      acceptanceCriteria: item.acceptanceCriteria ?? "",
                      responsibleRole: item.responsibleRole ?? "",
                    });
                  }}
                />
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function flattenTree(nodes: WbsTreeNode[]): WbsTreeNode[] {
  const result: WbsTreeNode[] = [];
  const walk = (list: WbsTreeNode[]) => {
    for (const node of list) {
      result.push(node);
      walk(node.children);
    }
  };
  walk(nodes);
  return result;
}
