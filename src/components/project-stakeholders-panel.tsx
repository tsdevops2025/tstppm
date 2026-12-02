"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  DangerButton,
  FieldLabel,
  FormError,
  PrimaryButton,
  TextSelect,
  TextTextarea,
} from "@/components/form-controls";
import {
  STAKEHOLDER_ROLES,
  stakeholderRoleLabels,
  type StakeholderRoleValue,
} from "@/lib/stakeholders";

type StakeholderOption = {
  id: string;
  name: string;
  email: string | null;
  organisation: { id: string; name: string } | null;
};

type ProjectStakeholderLink = {
  id: string;
  role: StakeholderRoleValue;
  notes: string | null;
  stakeholder: StakeholderOption;
};

type ProjectStakeholdersPanelProps = {
  projectId: string;
  initialLinks: ProjectStakeholderLink[];
  availableStakeholders: StakeholderOption[];
};

export function ProjectStakeholdersPanel({
  projectId,
  initialLinks,
  availableStakeholders,
}: ProjectStakeholdersPanelProps) {
  const router = useRouter();
  const [links, setLinks] = useState(initialLinks);
  const [stakeholderId, setStakeholderId] = useState("");
  const [role, setRole] = useState<StakeholderRoleValue>("SPONSOR");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const linkedIds = useMemo(() => new Set(links.map((link) => link.stakeholder.id)), [links]);
  const options = availableStakeholders.filter((item) => !linkedIds.has(item.id));

  async function onAdd(event: React.FormEvent) {
    event.preventDefault();
    if (!stakeholderId) {
      setError("Select a stakeholder to link");
      return;
    }
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/projects/${projectId}/stakeholders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stakeholderId, role, notes }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Failed to link stakeholder");
        return;
      }
      setLinks((current) => [...current, data]);
      setStakeholderId("");
      setNotes("");
      setRole("SPONSOR");
      router.refresh();
    } catch {
      setError("Network error while linking stakeholder");
    } finally {
      setPending(false);
    }
  }

  async function onRoleChange(linkId: string, nextRole: StakeholderRoleValue) {
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/projects/${projectId}/stakeholders/${linkId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: nextRole }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Failed to update role");
        return;
      }
      setLinks((current) => current.map((link) => (link.id === linkId ? data : link)));
      router.refresh();
    } catch {
      setError("Network error while updating role");
    } finally {
      setPending(false);
    }
  }

  async function onRemove(linkId: string) {
    if (!window.confirm("Remove this stakeholder from the project?")) return;
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/projects/${projectId}/stakeholders/${linkId}`, {
        method: "DELETE",
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Failed to remove stakeholder");
        return;
      }
      setLinks((current) => current.filter((link) => link.id !== linkId));
      router.refresh();
    } catch {
      setError("Network error while removing stakeholder");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={onAdd}
        className="space-y-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5"
      >
        <h2 className="text-lg font-semibold text-[var(--foreground)]">Add stakeholder</h2>
        {options.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">
            No unlinked stakeholders available.{" "}
            <Link href="/stakeholders/new" className="text-[var(--brand)] hover:underline">
              Create a stakeholder
            </Link>{" "}
            first.
          </p>
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <FieldLabel htmlFor="ps-stakeholder">Stakeholder</FieldLabel>
                <TextSelect
                  id="ps-stakeholder"
                  required
                  value={stakeholderId}
                  onChange={(event) => setStakeholderId(event.target.value)}
                >
                  <option value="">Select…</option>
                  {options.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                      {item.organisation ? ` (${item.organisation.name})` : ""}
                    </option>
                  ))}
                </TextSelect>
              </div>
              <div>
                <FieldLabel htmlFor="ps-role">Role</FieldLabel>
                <TextSelect
                  id="ps-role"
                  value={role}
                  onChange={(event) => setRole(event.target.value as StakeholderRoleValue)}
                >
                  {STAKEHOLDER_ROLES.map((value) => (
                    <option key={value} value={value}>
                      {stakeholderRoleLabels[value]}
                    </option>
                  ))}
                </TextSelect>
              </div>
            </div>
            <div>
              <FieldLabel htmlFor="ps-notes">Notes</FieldLabel>
              <TextTextarea
                id="ps-notes"
                rows={3}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
              />
            </div>
            <PrimaryButton type="submit" disabled={pending}>
              {pending ? "Saving…" : "Link to project"}
            </PrimaryButton>
          </>
        )}
        <FormError message={error} />
      </form>

      <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)]">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-[var(--border)] bg-[var(--surface-hover)] text-[var(--muted)]">
            <tr>
              <th className="px-4 py-3 font-medium">Stakeholder</th>
              <th className="px-4 py-3 font-medium">Organisation</th>
              <th className="px-4 py-3 font-medium">Role</th>
              <th className="px-4 py-3 font-medium">Notes</th>
              <th className="px-4 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {links.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-[var(--muted)]">
                  No stakeholders linked to this project yet.
                </td>
              </tr>
            ) : (
              links.map((link) => (
                <tr key={link.id} className="border-b border-[var(--border)] last:border-0">
                  <td className="px-4 py-3">
                    <Link
                      href={`/stakeholders/${link.stakeholder.id}/edit`}
                      className="font-medium text-[var(--brand)] hover:underline"
                    >
                      {link.stakeholder.name}
                    </Link>
                    {link.stakeholder.email ? (
                      <div className="text-[var(--muted)]">{link.stakeholder.email}</div>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 text-[var(--muted)]">
                    {link.stakeholder.organisation?.name ?? "—"}
                  </td>
                  <td className="px-4 py-3">
                    <TextSelect
                      value={link.role}
                      disabled={pending}
                      onChange={(event) =>
                        onRoleChange(link.id, event.target.value as StakeholderRoleValue)
                      }
                    >
                      {STAKEHOLDER_ROLES.map((value) => (
                        <option key={value} value={value}>
                          {stakeholderRoleLabels[value]}
                        </option>
                      ))}
                    </TextSelect>
                  </td>
                  <td className="max-w-xs px-4 py-3 text-[var(--muted)]">
                    {link.notes || "—"}
                  </td>
                  <td className="px-4 py-3">
                    <DangerButton type="button" disabled={pending} onClick={() => onRemove(link.id)}>
                      Remove
                    </DangerButton>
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
