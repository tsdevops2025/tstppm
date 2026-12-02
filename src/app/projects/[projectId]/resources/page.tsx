import { ProjectHubNav } from "@/components/project-hub-nav";
import { RegisterPanel } from "@/components/register-panel";
import { TeamsPanel } from "@/components/teams-panel";
import { getDb } from "@/lib/db";
import { RACI_TYPES } from "@/lib/pmbok";
import { loadProjectOr404, toClientJson } from "@/lib/project-hub";

export const instant = false;

type PageProps = { params: Promise<{ projectId: string }> };

export async function generateMetadata({ params }: PageProps) {
  const { projectId } = await params;
  const project = await loadProjectOr404(projectId);
  return { title: `${project.key} · Resources` };
}

export default async function ResourcesPage({ params }: PageProps) {
  const { projectId } = await params;
  const project = await loadProjectOr404(projectId);
  const prisma = await getDb();

  const [teams, projectSkills, stakeholders, allSkills, raci, capacity, onboarding] =
    await Promise.all([
      prisma.team.findMany({
        where: { projectId },
        orderBy: { name: "asc" },
        include: {
          members: {
            include: {
              stakeholder: {
                include: {
                  organisation: { select: { id: true, name: true } },
                  skills: { include: { skill: true } },
                },
              },
            },
            orderBy: { createdAt: "asc" },
          },
        },
      }),
      prisma.projectSkill.findMany({
        where: { projectId },
        include: { skill: true },
        orderBy: { createdAt: "asc" },
      }),
      prisma.stakeholder.findMany({
        orderBy: { name: "asc" },
        include: {
          organisation: { select: { id: true, name: true } },
          skills: { include: { skill: true } },
        },
      }),
      prisma.skill.findMany({ orderBy: { name: "asc" } }),
      prisma.raciEntry.findMany({ where: { projectId }, orderBy: { createdAt: "asc" } }),
      prisma.capacityStub.findMany({
        where: { projectId },
        orderBy: { createdAt: "asc" },
      }),
      prisma.onboardingChecklistItem.findMany({
        where: { projectId },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      }),
    ]);

  return (
    <section className="mx-auto max-w-6xl space-y-10 px-4 py-10">
      <ProjectHubNav
        projectId={project.id}
        projectKey={project.key}
        projectName={project.name}
        active="resources"
      />

      <TeamsPanel
        projectId={project.id}
        initialTeams={toClientJson(
          teams.map((team) => ({
            id: team.id,
            name: team.name,
            description: team.description,
            members: team.members.map((member) => ({
              id: member.id,
              roleTitle: member.roleTitle,
              allocationPct: member.allocationPct,
              stakeholder: {
                id: member.stakeholder.id,
                name: member.stakeholder.name,
                organisation: member.stakeholder.organisation,
                skills: member.stakeholder.skills.map((link) => ({
                  id: link.id,
                  skill: { id: link.skill.id, name: link.skill.name },
                })),
              },
            })),
          })),
        )}
        initialProjectSkills={toClientJson(
          projectSkills.map((item) => ({
            id: item.id,
            required: item.required,
            source: item.source,
            skill: { id: item.skill.id, name: item.skill.name },
          })),
        )}
        stakeholders={toClientJson(
          stakeholders.map((person) => ({
            id: person.id,
            name: person.name,
            organisation: person.organisation,
            skills: person.skills.map((link) => ({
              id: link.id,
              skill: { id: link.skill.id, name: link.skill.name },
            })),
          })),
        )}
        allSkills={toClientJson(
          allSkills.map((skill) => ({ id: skill.id, name: skill.name })),
        )}
      />

      <RegisterPanel
        projectId={project.id}
        kind="raci"
        title="RACI"
        fields={[
          { name: "activity", label: "Activity", required: true },
          { name: "roleOrPerson", label: "Role / person", required: true },
          {
            name: "raci",
            label: "RACI",
            type: "select",
            options: RACI_TYPES.map((value) => ({ value, label: value })),
          },
          { name: "notes", label: "Notes", type: "textarea" },
        ]}
        initialItems={toClientJson(raci)}
        columns={[
          { key: "activity", label: "Activity" },
          { key: "roleOrPerson", label: "Role / person" },
          { key: "raci", label: "RACI" },
        ]}
      />

      <RegisterPanel
        projectId={project.id}
        kind="capacity"
        title="Capacity stubs"
        fields={[
          { name: "personName", label: "Person", required: true },
          { name: "weekLabel", label: "Week label" },
          { name: "availableHrs", label: "Available hrs", type: "number" },
          { name: "allocatedHrs", label: "Allocated hrs", type: "number" },
          { name: "notes", label: "Notes", type: "textarea" },
        ]}
        initialItems={toClientJson(capacity)}
        columns={[
          { key: "personName", label: "Person" },
          { key: "weekLabel", label: "Week" },
          { key: "availableHrs", label: "Available" },
          { key: "allocatedHrs", label: "Allocated" },
        ]}
      />

      <RegisterPanel
        projectId={project.id}
        kind="onboarding"
        title="Onboarding checklist"
        fields={[
          { name: "text", label: "Item", required: true },
          { name: "sortOrder", label: "Sort", type: "number" },
        ]}
        initialItems={toClientJson(
          onboarding.map((item) => ({
            ...item,
            doneLabel: item.done ? "Yes" : "No",
          })),
        )}
        columns={[
          { key: "text", label: "Item" },
          { key: "doneLabel", label: "Done" },
        ]}
      />
    </section>
  );
}
