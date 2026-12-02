import { ProjectHubNav } from "@/components/project-hub-nav";
import { RegisterPanel } from "@/components/register-panel";
import { ScheduleWorkspace } from "@/components/schedule/schedule-workspace";
import { getDb } from "@/lib/db";
import { loadProjectOr404, toClientJson } from "@/lib/project-hub";
import { loadScheduleBundle } from "@/lib/schedule/load";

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
  const [milestones, bundle] = await Promise.all([
    prisma.milestone.findMany({
      where: { projectId },
      orderBy: { targetDate: "asc" },
      include: { dependsOn: true },
    }),
    loadScheduleBundle(prisma, { projectId }),
  ]);

  const milestoneRows = milestones.map((m) => ({
    id: m.id,
    name: m.name,
    description: m.description,
    targetDate: m.targetDate?.toISOString() ?? null,
    status: m.status,
    targetLabel: m.targetDate
      ? new Date(m.targetDate).toLocaleDateString("en-LK", {
          timeZone: "Asia/Colombo",
        })
      : "—",
    depsLabel: String(m.dependsOn.length),
  }));

  return (
    <section className="mx-auto max-w-[1400px] space-y-10 px-4 py-10">
      <ProjectHubNav
        projectId={project.id}
        projectKey={project.key}
        projectName={project.name}
        active="schedule"
      />

      <ScheduleWorkspace
        initial={bundle}
        projectId={project.id}
        defaultLens="gantt"
        title={`${project.key} schedule`}
        description="Project Gantt + calendar over the shared WBS / milestone / risk / procurement schedule source."
      />

      <RegisterPanel
        projectId={project.id}
        kind="milestones"
        title="Milestone register"
        fields={[
          { name: "name", label: "Name", required: true },
          { name: "description", label: "Description", type: "textarea" },
          { name: "targetDate", label: "Target date", type: "datetime" },
          { name: "status", label: "Status", placeholder: "planned" },
        ]}
        initialItems={toClientJson(milestoneRows)}
        columns={[
          { key: "name", label: "Name" },
          { key: "targetLabel", label: "Target" },
          { key: "status", label: "Status" },
          { key: "depsLabel", label: "Deps" },
        ]}
      />
    </section>
  );
}
