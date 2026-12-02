import { ProjectHubNav } from "@/components/project-hub-nav";
import { RegisterPanel } from "@/components/register-panel";
import { WbsPanel } from "@/components/wbs-panel";
import { getDb } from "@/lib/db";
import { loadProjectOr404 } from "@/lib/project-hub";
import { buildWbsTree, isScopeBaselineLocked } from "@/lib/wbs";

export const instant = false;

type PageProps = { params: Promise<{ projectId: string }> };

export async function generateMetadata({ params }: PageProps) {
  const { projectId } = await params;
  const project = await loadProjectOr404(projectId);
  return { title: `${project.key} · Scope` };
}

export default async function ScopePage({ params }: PageProps) {
  const { projectId } = await params;
  const project = await loadProjectOr404(projectId);
  const prisma = await getDb();

  const [items, changeRequests, milestones, requirements, acceptance, scopeLocked] =
    await Promise.all([
      prisma.wbsItem.findMany({ where: { projectId } }),
      prisma.changeRequest.findMany({
        where: { projectId },
        orderBy: { number: "asc" },
        select: { id: true, number: true, title: true, status: true },
      }),
      prisma.milestone.findMany({
        where: { projectId },
        orderBy: { name: "asc" },
        select: { id: true, name: true },
      }),
      prisma.requirement.findMany({
        where: { projectId },
        orderBy: { createdAt: "asc" },
        include: { wbsItem: { select: { code: true, name: true } } },
      }),
      prisma.acceptanceSignoff.findMany({
        where: { projectId },
        orderBy: { createdAt: "desc" },
      }),
      isScopeBaselineLocked(prisma, projectId),
    ]);

  return (
    <section className="mx-auto max-w-6xl space-y-10 px-4 py-10">
      <ProjectHubNav
        projectId={project.id}
        projectKey={project.key}
        projectName={project.name}
        active="scope"
      />

      <WbsPanel
        projectId={project.id}
        initialTree={buildWbsTree(items)}
        scopeLocked={scopeLocked}
        changeRequests={changeRequests}
        milestones={milestones}
      />

      <RegisterPanel
        projectId={project.id}
        kind="requirements"
        title="Requirements"
        fields={[
          { name: "title", label: "Title", required: true },
          { name: "code", label: "Code" },
          { name: "description", label: "Description", type: "textarea" },
          { name: "priority", label: "Priority", placeholder: "MEDIUM" },
          { name: "status", label: "Status", placeholder: "proposed" },
          { name: "source", label: "Source" },
          {
            name: "wbsItemId",
            label: "WBS item",
            type: "select",
            options: [
              { value: "", label: "None" },
              ...items.map((item) => ({
                value: item.id,
                label: `${item.code} — ${item.name}`,
              })),
            ],
          },
        ]}
        initialItems={requirements as unknown as Record<string, unknown>[]}
        columns={[
          { key: "code", label: "Code" },
          { key: "title", label: "Title" },
          { key: "priority", label: "Priority" },
          { key: "status", label: "Status" },
          {
            key: "wbs",
            label: "WBS",
            render: (item) => {
              const wbs = item.wbsItem as { code?: string; name?: string } | null;
              return wbs ? `${wbs.code} ${wbs.name}` : "—";
            },
          },
        ]}
      />

      <RegisterPanel
        projectId={project.id}
        kind="acceptance"
        title="Acceptance sign-off"
        fields={[
          { name: "title", label: "Title", required: true },
          { name: "deliverable", label: "Deliverable" },
          { name: "criteria", label: "Criteria", type: "textarea" },
          { name: "signedBy", label: "Signed by" },
          { name: "status", label: "Status", placeholder: "pending" },
          { name: "notes", label: "Notes", type: "textarea" },
        ]}
        initialItems={acceptance as unknown as Record<string, unknown>[]}
        columns={[
          { key: "title", label: "Title" },
          { key: "deliverable", label: "Deliverable" },
          { key: "status", label: "Status" },
          { key: "signedBy", label: "Signed by" },
        ]}
      />
    </section>
  );
}
