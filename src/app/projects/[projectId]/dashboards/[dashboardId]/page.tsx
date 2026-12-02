import Link from "next/link";
import { notFound } from "next/navigation";
import { ProjectHubNav } from "@/components/project-hub-nav";
import { DashboardBuilder } from "@/components/dashboards/dashboard-builder";
import { getDb } from "@/lib/db";
import { loadProjectOr404, toClientJson } from "@/lib/project-hub";
import { dashboardInclude } from "@/lib/dashboards/service";
import { computeAllMetrics } from "@/lib/dashboards/metrics";

export const instant = false;

type PageProps = { params: Promise<{ projectId: string; dashboardId: string }> };

export async function generateMetadata({ params }: PageProps) {
  const { projectId, dashboardId } = await params;
  const project = await loadProjectOr404(projectId);
  const prisma = await getDb();
  const dashboard = await prisma.dashboard.findUnique({
    where: { id: dashboardId },
    select: { name: true },
  });
  return { title: `${project.key} · ${dashboard?.name ?? "Dashboard"}` };
}

export default async function ProjectDashboardDetailPage({ params }: PageProps) {
  const { projectId, dashboardId } = await params;
  const project = await loadProjectOr404(projectId);
  const prisma = await getDb();
  const dashboard = await prisma.dashboard.findUnique({
    where: { id: dashboardId },
    include: dashboardInclude,
  });
  if (!dashboard) notFound();
  if (dashboard.projectId && dashboard.projectId !== projectId && !dashboard.isTemplate) {
    notFound();
  }

  const metrics = await computeAllMetrics({
    projectIds: [project.id],
    portfolioId: dashboard.portfolioId,
  });

  return (
    <section className="mx-auto max-w-7xl px-4 py-10">
      <ProjectHubNav
        projectId={project.id}
        projectKey={project.key}
        projectName={project.name}
        active="dashboards"
      />
      <p className="mb-4 text-sm text-[var(--muted)]">
        <Link
          href={`/projects/${project.id}/dashboards`}
          className="hover:text-[var(--foreground)]"
        >
          Project dashboards
        </Link>
        <span aria-hidden="true"> / </span>
        <span>{dashboard.name}</span>
      </p>
      <DashboardBuilder
        initial={toClientJson(dashboard) as never}
        initialMetrics={toClientJson(metrics)}
        projects={toClientJson([{ id: project.id, key: project.key, name: project.name }])}
        lockProjectId={project.id}
      />
    </section>
  );
}
