import { DodPanel } from "@/components/dod-panel";
import { ProjectHubNav } from "@/components/project-hub-nav";
import { RegisterPanel } from "@/components/register-panel";
import { getDb } from "@/lib/db";
import { loadProjectOr404, toClientJson } from "@/lib/project-hub";

export const instant = false;

type PageProps = { params: Promise<{ projectId: string }> };

export async function generateMetadata({ params }: PageProps) {
  const { projectId } = await params;
  const project = await loadProjectOr404(projectId);
  return { title: `${project.key} · Quality` };
}

export default async function QualityPage({ params }: PageProps) {
  const { projectId } = await params;
  const project = await loadProjectOr404(projectId);
  const prisma = await getDb();
  const [checklists, qaLogs, audits] = await Promise.all([
    prisma.dodChecklist.findMany({
      where: { projectId },
      include: { items: { orderBy: { sortOrder: "asc" } } },
      orderBy: { createdAt: "asc" },
    }),
    prisma.qaTestLog.findMany({ where: { projectId }, orderBy: { createdAt: "desc" } }),
    prisma.auditStub.findMany({ where: { projectId }, orderBy: { createdAt: "desc" } }),
  ]);

  return (
    <section className="mx-auto max-w-6xl space-y-10 px-4 py-10">
      <ProjectHubNav
        projectId={project.id}
        projectKey={project.key}
        projectName={project.name}
        active="quality"
      />

      <DodPanel
        projectId={project.id}
        initialChecklists={toClientJson(
          checklists.map((checklist) => ({
            id: checklist.id,
            name: checklist.name,
            description: checklist.description,
            items: checklist.items.map((item) => ({
              id: item.id,
              text: item.text,
              done: item.done,
              sortOrder: item.sortOrder,
            })),
          })),
        )}
      />

      <RegisterPanel
        projectId={project.id}
        kind="qa-tests"
        title="QA / test logs"
        fields={[
          { name: "title", label: "Title", required: true },
          { name: "result", label: "Result", placeholder: "pending" },
          { name: "notes", label: "Notes", type: "textarea" },
        ]}
        initialItems={toClientJson(qaLogs)}
        columns={[
          { key: "title", label: "Title" },
          { key: "result", label: "Result" },
          { key: "notes", label: "Notes" },
        ]}
      />

      <RegisterPanel
        projectId={project.id}
        kind="audits"
        title="Audit stubs"
        fields={[
          { name: "title", label: "Title", required: true },
          { name: "findings", label: "Findings", type: "textarea" },
          { name: "status", label: "Status", placeholder: "planned" },
        ]}
        initialItems={toClientJson(audits)}
        columns={[
          { key: "title", label: "Title" },
          { key: "status", label: "Status" },
          { key: "findings", label: "Findings" },
        ]}
      />
    </section>
  );
}
