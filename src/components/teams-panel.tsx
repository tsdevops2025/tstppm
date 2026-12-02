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
type StakeholderOption = {
  id: string;
  name: string;
  organisation: { id: string; name: string } | null;
  skills: { id: string; skill: Skill }[];
};

type TeamMember = {
  id: string;
  roleTitle: string | null;
  allocationPct: number;
  stakeholder: StakeholderOption;
};

type Team = {
  id: string;
  name: string;
  description: string | null;
  members: TeamMember[];
};

type ProjectSkill = {
  id: string;
  required: boolean;
  source: string | null;
  skill: Skill;
};

type TeamsPanelProps = {
  projectId: string;
  initialTeams: Team[];
  initialProjectSkills: ProjectSkill[];
  stakeholders: StakeholderOption[];
  allSkills: Skill[];
};

export function TeamsPanel({
  projectId,
  initialTeams,
  initialProjectSkills,
  stakeholders,
  allSkills,
}: TeamsPanelProps) {
  const router = useRouter();
  const [teams, setTeams] = useState(initialTeams);
  const [projectSkills, setProjectSkills] = useState(initialProjectSkills);
  const [teamName, setTeamName] = useState("");
  const [teamDescription, setTeamDescription] = useState("");
  const [memberTeamId, setMemberTeamId] = useState(initialTeams[0]?.id ?? "");
  const [stakeholderId, setStakeholderId] = useState("");
  const [roleTitle, setRoleTitle] = useState("");
  const [manualSkillId, setManualSkillId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const usedSkillIds = useMemo(
    () => new Set(projectSkills.map((item) => item.skill.id)),
    [projectSkills],
  );

  async function refreshSkills() {
    const response = await fetch(`/api/projects/${projectId}/skills`);
    const data = await response.json();
    if (response.ok) setProjectSkills(data.skills);
  }

  async function onCreateTeam(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/projects/${projectId}/teams`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: teamName, description: teamDescription }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Failed to create team");
        return;
      }
      setTeams((current) => [...current, data]);
      setMemberTeamId(data.id);
      setTeamName("");
      setTeamDescription("");
      router.refresh();
    } catch {
      setError("Network error");
    } finally {
      setPending(false);
    }
  }

  async function onAddMember(event: React.FormEvent) {
    event.preventDefault();
    if (!memberTeamId || !stakeholderId) {
      setError("Select a team and stakeholder");
      return;
    }
    setPending(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/projects/${projectId}/teams/${memberTeamId}/members`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ stakeholderId, roleTitle }),
        },
      );
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Failed to add member");
        return;
      }
      setTeams((current) =>
        current.map((team) =>
          team.id === memberTeamId
            ? { ...team, members: [...team.members, data] }
            : team,
        ),
      );
      setStakeholderId("");
      setRoleTitle("");
      await refreshSkills();
      router.refresh();
    } catch {
      setError("Network error");
    } finally {
      setPending(false);
    }
  }

  async function onRemoveMember(teamId: string, memberId: string) {
    setPending(true);
    setError(null);
    try {
      const response = await fetch(
        `/api/projects/${projectId}/teams/${teamId}/members/${memberId}`,
        { method: "DELETE" },
      );
      if (!response.ok) {
        const data = await response.json();
        setError(data.error ?? "Failed to remove member");
        return;
      }
      setTeams((current) =>
        current.map((team) =>
          team.id === teamId
            ? { ...team, members: team.members.filter((member) => member.id !== memberId) }
            : team,
        ),
      );
      router.refresh();
    } catch {
      setError("Network error");
    } finally {
      setPending(false);
    }
  }

  async function onDeleteTeam(teamId: string) {
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/projects/${projectId}/teams/${teamId}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const data = await response.json();
        setError(data.error ?? "Failed to delete team");
        return;
      }
      setTeams((current) => current.filter((team) => team.id !== teamId));
      router.refresh();
    } catch {
      setError("Network error");
    } finally {
      setPending(false);
    }
  }

  async function onAddSkill(event: React.FormEvent) {
    event.preventDefault();
    if (!manualSkillId) return;
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/projects/${projectId}/skills`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ skillId: manualSkillId, required: true }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Failed to add skill");
        return;
      }
      setProjectSkills((current) => [...current, data]);
      setManualSkillId("");
      router.refresh();
    } catch {
      setError("Network error");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-semibold text-[var(--foreground)]">Teams & skills</h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          Build project teams from stakeholders. Adding a member attaches their skills to the
          project skill set.
        </p>
      </div>

      <FormError message={error} />

      <form
        onSubmit={onCreateTeam}
        className="grid gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 md:grid-cols-2"
      >
        <div>
          <FieldLabel htmlFor="team-name">Team name</FieldLabel>
          <TextInput
            id="team-name"
            value={teamName}
            required
            onChange={(event) => setTeamName(event.target.value)}
          />
        </div>
        <div>
          <FieldLabel htmlFor="team-desc">Description</FieldLabel>
          <TextInput
            id="team-desc"
            value={teamDescription}
            onChange={(event) => setTeamDescription(event.target.value)}
          />
        </div>
        <div className="md:col-span-2">
          <PrimaryButton type="submit" disabled={pending}>
            Create team
          </PrimaryButton>
        </div>
      </form>

      <form
        onSubmit={onAddMember}
        className="grid gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 md:grid-cols-3"
      >
        <div>
          <FieldLabel htmlFor="member-team">Team</FieldLabel>
          <TextSelect
            id="member-team"
            value={memberTeamId}
            onChange={(event) => setMemberTeamId(event.target.value)}
          >
            <option value="">Select team</option>
            {teams.map((team) => (
              <option key={team.id} value={team.id}>
                {team.name}
              </option>
            ))}
          </TextSelect>
        </div>
        <div>
          <FieldLabel htmlFor="member-stakeholder">Stakeholder</FieldLabel>
          <TextSelect
            id="member-stakeholder"
            value={stakeholderId}
            onChange={(event) => setStakeholderId(event.target.value)}
          >
            <option value="">Select stakeholder</option>
            {stakeholders.map((person) => (
              <option key={person.id} value={person.id}>
                {person.name}
                {person.skills.length ? ` (${person.skills.length} skills)` : ""}
              </option>
            ))}
          </TextSelect>
        </div>
        <div>
          <FieldLabel htmlFor="member-role">Role title</FieldLabel>
          <TextInput
            id="member-role"
            value={roleTitle}
            placeholder="e.g. Tech lead"
            onChange={(event) => setRoleTitle(event.target.value)}
          />
        </div>
        <div className="md:col-span-3">
          <PrimaryButton type="submit" disabled={pending}>
            Add team member
          </PrimaryButton>
        </div>
      </form>

      <div className="space-y-4">
        {teams.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">No teams yet.</p>
        ) : (
          teams.map((team) => (
            <div
              key={team.id}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4"
            >
              <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-[var(--foreground)]">{team.name}</h3>
                  {team.description ? (
                    <p className="text-sm text-[var(--muted)]">{team.description}</p>
                  ) : null}
                </div>
                <DangerButton
                  type="button"
                  disabled={pending}
                  onClick={() => onDeleteTeam(team.id)}
                >
                  Delete team
                </DangerButton>
              </div>
              {team.members.length === 0 ? (
                <p className="text-sm text-[var(--muted)]">No members.</p>
              ) : (
                <ul className="space-y-2">
                  {team.members.map((member) => (
                    <li
                      key={member.id}
                      className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] pt-2 text-sm"
                    >
                      <div>
                        <span className="font-medium text-[var(--foreground)]">
                          {member.stakeholder.name}
                        </span>
                        {member.roleTitle ? (
                          <span className="text-[var(--muted)]"> · {member.roleTitle}</span>
                        ) : null}
                        <div className="text-[var(--muted)]">
                          {member.stakeholder.skills.map((link) => link.skill.name).join(", ") ||
                            "No skills on stakeholder"}
                        </div>
                      </div>
                      <DangerButton
                        type="button"
                        disabled={pending}
                        onClick={() => onRemoveMember(team.id, member.id)}
                      >
                        Remove
                      </DangerButton>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ))
        )}
      </div>

      <div>
        <h3 className="mb-2 text-lg font-semibold text-[var(--foreground)]">
          Project skills
        </h3>
        <form onSubmit={onAddSkill} className="mb-4 flex flex-wrap items-end gap-3">
          <div className="min-w-[220px] flex-1">
            <FieldLabel htmlFor="manual-skill">Add skill manually</FieldLabel>
            <TextSelect
              id="manual-skill"
              value={manualSkillId}
              onChange={(event) => setManualSkillId(event.target.value)}
            >
              <option value="">Select skill</option>
              {allSkills
                .filter((skill) => !usedSkillIds.has(skill.id))
                .map((skill) => (
                  <option key={skill.id} value={skill.id}>
                    {skill.name}
                  </option>
                ))}
            </TextSelect>
          </div>
          <PrimaryButton type="submit" disabled={pending || !manualSkillId}>
            Add skill
          </PrimaryButton>
        </form>
        <div className="flex flex-wrap gap-2">
          {projectSkills.length === 0 ? (
            <p className="text-sm text-[var(--muted)]">No project skills yet.</p>
          ) : (
            projectSkills.map((item) => (
              <span
                key={item.id}
                className="rounded-md border border-[var(--border)] bg-[var(--brand-soft)] px-2.5 py-1 text-sm text-[var(--foreground)]"
              >
                {item.skill.name}
                <span className="text-[var(--muted)]">
                  {" "}
                  · {item.source === "team-member" ? "from team" : "manual"}
                </span>
              </span>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
