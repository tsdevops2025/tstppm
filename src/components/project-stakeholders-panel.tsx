"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useMemo, useState } from "react";
import {
  DangerButton,
  FieldLabel,
  FormError,
  PrimaryButton,
  TextSelect,
  TextTextarea,
} from "@/components/form-controls";
import {
  ENGAGEMENT_LEVELS,
  INFLUENCE_LEVELS,
  STAKEHOLDER_ROLES,
  engagementLevelLabels,
  influenceLevelLabels,
  powerInterestQuadrant,
  stakeholderClassificationLabels,
  stakeholderRoleLabels,
  type EngagementLevelValue,
  type InfluenceLevelValue,
  type StakeholderClassificationValue,
  type StakeholderRoleValue,
} from "@/lib/stakeholders";

type StakeholderOption = {
  id: string;
  name: string;
  email: string | null;
  classification: StakeholderClassificationValue;
  organisation: { id: string; name: string } | null;
};

type ProjectStakeholderLink = {
  id: string;
  role: StakeholderRoleValue;
  notes: string | null;
  power: InfluenceLevelValue;
  interest: InfluenceLevelValue;
  currentEngagement: EngagementLevelValue;
  desiredEngagement: EngagementLevelValue;
  strategy: string | null;
  stakeholder: StakeholderOption;
};

type ProjectStakeholdersPanelProps = {
  projectId: string;
  initialLinks: ProjectStakeholderLink[];
  availableStakeholders: StakeholderOption[];
};

const defaultForm = {
  stakeholderId: "",
  role: "SPONSOR" as StakeholderRoleValue,
  notes: "",
  power: "MEDIUM" as InfluenceLevelValue,
  interest: "MEDIUM" as InfluenceLevelValue,
  currentEngagement: "NEUTRAL" as EngagementLevelValue,
  desiredEngagement: "SUPPORTIVE" as EngagementLevelValue,
  strategy: "",
};

export function ProjectStakeholdersPanel({
  projectId,
  initialLinks,
  availableStakeholders,
}: ProjectStakeholdersPanelProps) {
  const router = useRouter();
  const [links, setLinks] = useState(initialLinks);
  const [form, setForm] = useState(defaultForm);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const linkedIds = useMemo(() => new Set(links.map((link) => link.stakeholder.id)), [links]);
  const options = availableStakeholders.filter((item) => !linkedIds.has(item.id));

  async function onAdd(event: React.FormEvent) {
    event.preventDefault();
    if (!form.stakeholderId) {
      setError("Select a stakeholder to link");
      return;
    }
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/projects/${projectId}/stakeholders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Failed to link stakeholder");
        return;
      }
      setLinks((current) => [...current, data]);
      setForm(defaultForm);
      router.refresh();
    } catch {
      setError("Network error while linking stakeholder");
    } finally {
      setPending(false);
    }
  }

  async function patchLink(linkId: string, patch: Record<string, string | null>) {
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/projects/${projectId}/stakeholders/${linkId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Failed to update register entry");
        return;
      }
      setLinks((current) => current.map((link) => (link.id === linkId ? data : link)));
      router.refresh();
    } catch {
      setError("Network error while updating register");
    } finally {
      setPending(false);
    }
  }

  async function onRemove(linkId: string) {
    if (!window.confirm("Remove this stakeholder from the project register?")) return;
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

  const quadrantCounts = useMemo(() => {
    const counts: Record<string, number> = {
      "Manage closely": 0,
      "Keep satisfied": 0,
      "Keep informed": 0,
      Monitor: 0,
    };
    for (const link of links) {
      counts[powerInterestQuadrant(link.power, link.interest)] += 1;
    }
    return counts;
  }, [links]);

  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-4">
        {Object.entries(quadrantCounts).map(([label, count]) => (
          <div
            key={label}
            className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-3"
          >
            <div className="text-xs uppercase tracking-wide text-[var(--muted)]">{label}</div>
            <div className="mt-1 text-2xl font-semibold text-[var(--foreground)]">{count}</div>
          </div>
        ))}
      </div>

      <form
        onSubmit={onAdd}
        className="space-y-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5"
      >
        <h2 className="text-lg font-semibold text-[var(--foreground)]">
          Identify & add to register
        </h2>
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
                  value={form.stakeholderId}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, stakeholderId: event.target.value }))
                  }
                >
                  <option value="">Select…</option>
                  {options.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                      {item.organisation ? ` (${item.organisation.name})` : ""}
                      {` · ${stakeholderClassificationLabels[item.classification]}`}
                    </option>
                  ))}
                </TextSelect>
              </div>
              <div>
                <FieldLabel htmlFor="ps-role">Role</FieldLabel>
                <TextSelect
                  id="ps-role"
                  value={form.role}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      role: event.target.value as StakeholderRoleValue,
                    }))
                  }
                >
                  {STAKEHOLDER_ROLES.map((value) => (
                    <option key={value} value={value}>
                      {stakeholderRoleLabels[value]}
                    </option>
                  ))}
                </TextSelect>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <FieldLabel htmlFor="ps-power">Power / influence</FieldLabel>
                <TextSelect
                  id="ps-power"
                  value={form.power}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      power: event.target.value as InfluenceLevelValue,
                    }))
                  }
                >
                  {INFLUENCE_LEVELS.map((value) => (
                    <option key={value} value={value}>
                      {influenceLevelLabels[value]}
                    </option>
                  ))}
                </TextSelect>
              </div>
              <div>
                <FieldLabel htmlFor="ps-interest">Interest</FieldLabel>
                <TextSelect
                  id="ps-interest"
                  value={form.interest}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      interest: event.target.value as InfluenceLevelValue,
                    }))
                  }
                >
                  {INFLUENCE_LEVELS.map((value) => (
                    <option key={value} value={value}>
                      {influenceLevelLabels[value]}
                    </option>
                  ))}
                </TextSelect>
              </div>
              <div>
                <FieldLabel htmlFor="ps-current">Current engagement</FieldLabel>
                <TextSelect
                  id="ps-current"
                  value={form.currentEngagement}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      currentEngagement: event.target.value as EngagementLevelValue,
                    }))
                  }
                >
                  {ENGAGEMENT_LEVELS.map((value) => (
                    <option key={value} value={value}>
                      {engagementLevelLabels[value]}
                    </option>
                  ))}
                </TextSelect>
              </div>
              <div>
                <FieldLabel htmlFor="ps-desired">Desired engagement</FieldLabel>
                <TextSelect
                  id="ps-desired"
                  value={form.desiredEngagement}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      desiredEngagement: event.target.value as EngagementLevelValue,
                    }))
                  }
                >
                  {ENGAGEMENT_LEVELS.map((value) => (
                    <option key={value} value={value}>
                      {engagementLevelLabels[value]}
                    </option>
                  ))}
                </TextSelect>
              </div>
            </div>

            <div>
              <FieldLabel htmlFor="ps-strategy">Engagement strategy</FieldLabel>
              <TextTextarea
                id="ps-strategy"
                rows={2}
                placeholder="How will you move them toward the desired engagement level?"
                value={form.strategy}
                onChange={(event) =>
                  setForm((current) => ({ ...current, strategy: event.target.value }))
                }
              />
            </div>
            <div>
              <FieldLabel htmlFor="ps-notes">Notes</FieldLabel>
              <TextTextarea
                id="ps-notes"
                rows={2}
                value={form.notes}
                onChange={(event) =>
                  setForm((current) => ({ ...current, notes: event.target.value }))
                }
              />
            </div>
            <PrimaryButton type="submit" disabled={pending}>
              {pending ? "Saving…" : "Add to register"}
            </PrimaryButton>
          </>
        )}
        <FormError message={error} />
      </form>

      <div className="overflow-x-auto rounded-lg border border-[var(--border)] bg-[var(--surface)]">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-[var(--border)] bg-[var(--surface-hover)] text-[var(--muted)]">
            <tr>
              <th className="px-3 py-3 font-medium">Stakeholder</th>
              <th className="px-3 py-3 font-medium">Class</th>
              <th className="px-3 py-3 font-medium">Role</th>
              <th className="px-3 py-3 font-medium">Power</th>
              <th className="px-3 py-3 font-medium">Interest</th>
              <th className="px-3 py-3 font-medium">Grid</th>
              <th className="px-3 py-3 font-medium">Current → Desired</th>
              <th className="px-3 py-3 font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {links.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-[var(--muted)]">
                  Stakeholder register is empty. Identify and add stakeholders above.
                </td>
              </tr>
            ) : (
              links.map((link) => (
                <Fragment key={link.id}>
                  <tr className="border-b border-[var(--border)]">
                    <td className="px-3 py-3">
                      <Link
                        href={`/stakeholders/${link.stakeholder.id}/edit`}
                        className="font-medium text-[var(--brand)] hover:underline"
                      >
                        {link.stakeholder.name}
                      </Link>
                      <div className="text-[var(--muted)]">
                        {link.stakeholder.organisation?.name ?? "—"}
                      </div>
                    </td>
                    <td className="px-3 py-3 text-[var(--muted)]">
                      {stakeholderClassificationLabels[link.stakeholder.classification]}
                    </td>
                    <td className="px-3 py-3">
                      <TextSelect
                        value={link.role}
                        disabled={pending}
                        onChange={(event) =>
                          patchLink(link.id, { role: event.target.value })
                        }
                      >
                        {STAKEHOLDER_ROLES.map((value) => (
                          <option key={value} value={value}>
                            {stakeholderRoleLabels[value]}
                          </option>
                        ))}
                      </TextSelect>
                    </td>
                    <td className="px-3 py-3">
                      <TextSelect
                        value={link.power}
                        disabled={pending}
                        onChange={(event) =>
                          patchLink(link.id, { power: event.target.value })
                        }
                      >
                        {INFLUENCE_LEVELS.map((value) => (
                          <option key={value} value={value}>
                            {influenceLevelLabels[value]}
                          </option>
                        ))}
                      </TextSelect>
                    </td>
                    <td className="px-3 py-3">
                      <TextSelect
                        value={link.interest}
                        disabled={pending}
                        onChange={(event) =>
                          patchLink(link.id, { interest: event.target.value })
                        }
                      >
                        {INFLUENCE_LEVELS.map((value) => (
                          <option key={value} value={value}>
                            {influenceLevelLabels[value]}
                          </option>
                        ))}
                      </TextSelect>
                    </td>
                    <td className="px-3 py-3 text-[var(--muted)]">
                      {powerInterestQuadrant(link.power, link.interest)}
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex min-w-[12rem] flex-col gap-1">
                        <TextSelect
                          value={link.currentEngagement}
                          disabled={pending}
                          onChange={(event) =>
                            patchLink(link.id, { currentEngagement: event.target.value })
                          }
                        >
                          {ENGAGEMENT_LEVELS.map((value) => (
                            <option key={value} value={value}>
                              {engagementLevelLabels[value]}
                            </option>
                          ))}
                        </TextSelect>
                        <TextSelect
                          value={link.desiredEngagement}
                          disabled={pending}
                          onChange={(event) =>
                            patchLink(link.id, { desiredEngagement: event.target.value })
                          }
                        >
                          {ENGAGEMENT_LEVELS.map((value) => (
                            <option key={value} value={value}>
                              {engagementLevelLabels[value]}
                            </option>
                          ))}
                        </TextSelect>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <div className="flex flex-col gap-1">
                        <button
                          type="button"
                          className="text-left text-[var(--brand)] hover:underline"
                          onClick={() =>
                            setExpandedId((current) => (current === link.id ? null : link.id))
                          }
                        >
                          {expandedId === link.id ? "Hide strategy" : "Strategy"}
                        </button>
                        <DangerButton
                          type="button"
                          disabled={pending}
                          onClick={() => onRemove(link.id)}
                        >
                          Remove
                        </DangerButton>
                      </div>
                    </td>
                  </tr>
                  {expandedId === link.id ? (
                    <tr className="border-b border-[var(--border)] bg-[var(--surface-hover)]/40">
                      <td colSpan={8} className="px-4 py-3">
                        <FieldLabel htmlFor={`strategy-${link.id}`}>Engagement strategy</FieldLabel>
                        <TextTextarea
                          id={`strategy-${link.id}`}
                          rows={2}
                          defaultValue={link.strategy ?? ""}
                          disabled={pending}
                          onBlur={(event) => {
                            const next = event.target.value;
                            if ((link.strategy ?? "") !== next) {
                              void patchLink(link.id, { strategy: next });
                            }
                          }}
                        />
                        {link.notes ? (
                          <p className="mt-2 text-sm text-[var(--muted)]">Notes: {link.notes}</p>
                        ) : null}
                      </td>
                    </tr>
                  ) : null}
                </Fragment>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
