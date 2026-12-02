import { ProjectHubNav } from "@/components/project-hub-nav";
import { RegisterPanel } from "@/components/register-panel";
import { getDb } from "@/lib/db";
import { loadProjectOr404, toClientJson } from "@/lib/project-hub";

export const instant = false;

type PageProps = { params: Promise<{ projectId: string }> };

export async function generateMetadata({ params }: PageProps) {
  const { projectId } = await params;
  const project = await loadProjectOr404(projectId);
  return { title: `${project.key} · Schedule` };
}

export default async function SchedulePage({ params }: PageProps) {
  const { projectId } = await params;
  const project = await loadProjectOr404(projectId);
  const prisma = await getDb();
  const milestones = await prisma.milestone.findMany({
    where: { projectId },
    orderBy: { targetDate: "asc" },
    include: { dependsOn: true },
  });

  return (
    <section className="mx-auto max-w-6xl space-y-10 px-4 py-10">
      <ProjectHubNav
        projectId={project.id}
        projectKey={project.key}
        projectName={project.name}
        active="schedule"
      />
      <p className="text-sm text-[var(--muted)]">
        Milestone register with dependency stubs. Full Gantt linking ships in a later phase.
      </p>
      <RegisterPanel
        projectId={project.id}
        kind="milestones"
        title="Milestones"
        fields={[
          { name: "name", label: "Name", required: true },
          { name: "description", label: "Description", type: "textarea" },
          { name: "targetDate", label: "Target date", type: "datetime" },
          { name: "status", label: "Status", placeholder: "planned" },
        ]}
        initialItems={toClientJson(
          milestones.map((item) => ({
            ...item,
            targetDateLabel: item.targetDate
              ? item.targetDate.toLocaleDateString()
              : "—",
            depsCount: String(item.dependsOn.length),
          })),
        )}
        columns={[
          { key: "name", label: "Name" },
          { key: "targetDateLabel", label: "Target" },
          { key: "status", label: "Status" },
          { key: "depsCount", label: "Deps" },
        ]}
      />
    </section>
  );
}
