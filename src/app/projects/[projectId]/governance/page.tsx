import { BaselinesPanel } from "@/components/baselines-panel";
import { CharterForm } from "@/components/charter-form";
import { ProjectHubNav } from "@/components/project-hub-nav";
import { RegisterPanel } from "@/components/register-panel";
import { getDb } from "@/lib/db";
import { CHANGE_REQUEST_STATUSES } from "@/lib/pmbok";
import { loadProjectOr404, toClientJson } from "@/lib/project-hub";

export const instant = false;

type PageProps = { params: Promise<{ projectId: string }> };

export async function generateMetadata({ params }: PageProps) {
  const { projectId } = await params;
  const project = await loadProjectOr404(projectId);
  return { title: `${project.key} · Governance` };
}

function toLocalInput(value: Date | null | undefined): string {
  if (!value) return "";
  const iso = value.toISOString();
  return iso.slice(0, 16);
}

export default async function GovernancePage({ params }: PageProps) {
  const { projectId } = await params;
  const project = await loadProjectOr404(projectId);
  const prisma = await getDb();

  const [charter, changeRequests, decisions, escalations, baselines] = await Promise.all([
    prisma.projectCharter.findUnique({ where: { projectId } }),
    prisma.changeRequest.findMany({ where: { projectId }, orderBy: { number: "asc" } }),
    prisma.decisionLogEntry.findMany({
      where: { projectId },
      orderBy: { decidedAt: "desc" },
    }),
    prisma.escalationMatrixEntry.findMany({
      where: { projectId },
      orderBy: [{ level: "asc" }, { createdAt: "asc" }],
    }),
    prisma.projectBaseline.findMany({
      where: { projectId },
      orderBy: [{ kind: "asc" }, { createdAt: "desc" }],
    }),
  ]);

  return (
    <section className="mx-auto max-w-6xl space-y-10 px-4 py-10">
      <ProjectHubNav
        projectId={project.id}
        projectKey={project.key}
        projectName={project.name}
        active="governance"
      />

      <CharterForm
        projectId={project.id}
        initial={
          charter
            ? {
                purpose: charter.purpose ?? "",
                objectives: charter.objectives ?? "",
                successCriteria: charter.successCriteria ?? "",
                highLevelScope: charter.highLevelScope ?? "",
                assumptions: charter.assumptions ?? "",
                constraints: charter.constraints ?? "",
                sponsorName: charter.sponsorName ?? "",
                approvedAt: toLocalInput(charter.approvedAt),
              }
            : null
        }
      />

      <RegisterPanel
        projectId={project.id}
        kind="change-requests"
        title="Change request log"
        description="Track proposed changes. Required when scope baseline is locked before adding WBS."
        fields={[
          { name: "title", label: "Title", required: true },
          { name: "description", label: "Description", type: "textarea" },
          { name: "rationale", label: "Rationale", type: "textarea" },
          { name: "impactScope", label: "Scope impact" },
          { name: "impactSchedule", label: "Schedule impact" },
          { name: "impactCost", label: "Cost impact" },
          {
            name: "status",
            label: "Status",
            type: "select",
            options: CHANGE_REQUEST_STATUSES.map((status) => ({
              value: status,
              label: status,
            })),
          },
        ]}
        initialItems={toClientJson(
          changeRequests.map((item) => ({
            ...item,
            crNumber: `CR-${item.number}`,
          })),
        )}
        columns={[
          { key: "crNumber", label: "CR#" },
          { key: "title", label: "Title" },
          { key: "status", label: "Status" },
        ]}
      />

      <RegisterPanel
        projectId={project.id}
        kind="decisions"
        title="Decision log"
        fields={[
          { name: "title", label: "Title", required: true },
          { name: "decision", label: "Decision", type: "textarea", required: true },
          { name: "context", label: "Context", type: "textarea" },
          { name: "decidedBy", label: "Decided by" },
        ]}
        initialItems={toClientJson(decisions)}
        columns={[
          { key: "title", label: "Title" },
          { key: "decision", label: "Decision" },
          { key: "decidedBy", label: "By" },
        ]}
      />

      <RegisterPanel
        projectId={project.id}
        kind="escalations"
        title="Escalation matrix"
        fields={[
          { name: "level", label: "Level", type: "number", required: true },
          { name: "trigger", label: "Trigger", required: true },
          { name: "ownerRole", label: "Owner role" },
          { name: "contactName", label: "Contact" },
          { name: "contactEmail", label: "Email" },
          { name: "notes", label: "Notes", type: "textarea" },
        ]}
        initialItems={toClientJson(escalations)}
        columns={[
          { key: "level", label: "Level" },
          { key: "trigger", label: "Trigger" },
          { key: "ownerRole", label: "Owner" },
          { key: "contactName", label: "Contact" },
        ]}
      />

      <BaselinesPanel
        projectId={project.id}
        initialBaselines={toClientJson(
          baselines.map((item) => ({
            id: item.id,
            kind: item.kind,
            name: item.name,
            locked: item.locked,
            lockedAt: item.lockedAt?.toISOString() ?? null,
            notes: item.notes,
            createdAt: item.createdAt.toISOString(),
          })),
        )}
      />
    </section>
  );
}
