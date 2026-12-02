import { ProjectHubNav } from "@/components/project-hub-nav";
import { DashboardList } from "@/components/dashboards/dashboard-list";
import { getDb } from "@/lib/db";
import { loadProjectOr404, toClientJson } from "@/lib/project-hub";
import { ensureRoleTemplates, dashboardInclude } from "@/lib/dashboards/service";

export const instant = false;

type PageProps = { params: Promise<{ projectId: string }> };

export async function generateMetadata({ params }: PageProps) {
  const { projectId } = await params;
  const project = await loadProjectOr404(projectId);
  return { title: `${project.key} · Dashboards` };
}

export default async function ProjectDashboardsPage({ params }: PageProps) {
  const { projectId } = await params;
  const project = await loadProjectOr404(projectId);
  const prisma = await getDb();
  await ensureRoleTemplates();

  const dashboards = await prisma.dashboard.findMany({
    where: {
      OR: [{ projectId }, { isTemplate: true }],
    },
    orderBy: [{ isTemplate: "desc" }, { updatedAt: "desc" }],
    include: dashboardInclude,
  });

  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <ProjectHubNav
        projectId={project.id}
        projectKey={project.key}
        projectName={project.name}
        active="dashboards"
      />
      <h2 className="mb-2 text-2xl font-semibold tracking-tight">Project dashboards</h2>
      <p className="mb-8 max-w-3xl text-[var(--muted)]">
        Live widgets scoped to {project.key}. Templates can be cloned into this project.
      </p>
      <DashboardList
        initialDashboards={toClientJson(dashboards)}
        projects={toClientJson([{ id: project.id, key: project.key, name: project.name }])}
        defaultProjectId={project.id}
        detailBasePath={`/projects/${project.id}/dashboards`}
      />
    </section>
  );
}
