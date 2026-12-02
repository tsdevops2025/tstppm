import { IssueLogPanel } from "@/components/issue-log-panel";
import { ProjectHubNav } from "@/components/project-hub-nav";
import { RegisterPanel } from "@/components/register-panel";
import { getDb } from "@/lib/db";
import { PROB_IMPACTS, RISK_STATUSES } from "@/lib/pmbok";
import { loadProjectOr404 } from "@/lib/project-hub";

export const instant = false;

type PageProps = { params: Promise<{ projectId: string }> };

export async function generateMetadata({ params }: PageProps) {
  const { projectId } = await params;
  const project = await loadProjectOr404(projectId);
  return { title: `${project.key} · Risks` };
}

export default async function RisksPage({ params }: PageProps) {
  const { projectId } = await params;
  const project = await loadProjectOr404(projectId);
  const prisma = await getDb();

  const [risks, issueLogs, wbsItems, milestones] = await Promise.all([
    prisma.riskRegisterEntry.findMany({
      where: { projectId },
      orderBy: { createdAt: "desc" },
      include: { _count: { select: { issueLogs: true } } },
    }),
    prisma.issueLogEntry.findMany({
      where: { projectId },
      orderBy: { createdAt: "desc" },
      include: { risk: { select: { id: true, title: true } } },
    }),
    prisma.wbsItem.findMany({
      where: { projectId },
      orderBy: { code: "asc" },
      select: { id: true, code: true, name: true },
    }),
    prisma.milestone.findMany({
      where: { projectId },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  return (
    <section className="mx-auto max-w-6xl space-y-10 px-4 py-10">
      <ProjectHubNav
        projectId={project.id}
        projectKey={project.key}
        projectName={project.name}
        active="risks"
      />

      <RegisterPanel
        projectId={project.id}
        kind="risks"
        title="Risk register"
        fields={[
          { name: "title", label: "Title", required: true },
          { name: "description", label: "Description", type: "textarea" },
          {
            name: "probability",
            label: "Probability",
            type: "select",
            options: PROB_IMPACTS.map((value) => ({ value, label: value })),
          },
          {
            name: "impact",
            label: "Impact",
            type: "select",
            options: PROB_IMPACTS.map((value) => ({ value, label: value })),
          },
          { name: "mitigation", label: "Mitigation", type: "textarea" },
          { name: "owner", label: "Owner" },
          {
            name: "status",
            label: "Status",
            type: "select",
            options: RISK_STATUSES.map((status) => ({ value: status, label: status })),
          },
        ]}
        initialItems={risks as unknown as Record<string, unknown>[]}
        columns={[
          { key: "title", label: "Title" },
          { key: "probability", label: "P" },
          { key: "impact", label: "I" },
          { key: "status", label: "Status" },
          { key: "mitigation", label: "Mitigation" },
        ]}
      />

      <IssueLogPanel
        projectId={project.id}
        initialItems={issueLogs as unknown as Record<string, unknown>[]}
        wbsOptions={wbsItems.map((item) => ({
          value: item.id,
          label: `${item.code} — ${item.name}`,
        }))}
        milestoneOptions={milestones.map((item) => ({
          value: item.id,
          label: item.name,
        }))}
        riskOptions={risks.map((item) => ({
          value: item.id,
          label: item.title,
        }))}
      />
    </section>
  );
}
