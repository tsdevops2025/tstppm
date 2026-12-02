import Link from "next/link";
import { notFound } from "next/navigation";
import { DashboardBuilder } from "@/components/dashboards/dashboard-builder";
import { getDb } from "@/lib/db";
import { toClientJson } from "@/lib/project-hub";
import { dashboardInclude } from "@/lib/dashboards/service";
import { computeAllMetrics } from "@/lib/dashboards/metrics";

export const instant = false;

type PageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: PageProps) {
  const { id } = await params;
  const prisma = await getDb();
  const dashboard = await prisma.dashboard.findUnique({
    where: { id },
    select: { name: true },
  });
  return { title: dashboard?.name ?? "Dashboard" };
}

export default async function DashboardDetailPage({ params }: PageProps) {
  const { id } = await params;
  const prisma = await getDb();
  const [dashboard, projects] = await Promise.all([
    prisma.dashboard.findUnique({
      where: { id },
      include: dashboardInclude,
    }),
    prisma.project.findMany({
      orderBy: { key: "asc" },
      select: { id: true, key: true, name: true },
    }),
  ]);
  if (!dashboard) notFound();

  const metrics = await computeAllMetrics({
    projectIds: dashboard.projectId ? [dashboard.projectId] : [],
    portfolioId: dashboard.portfolioId,
  });

  return (
    <section className="mx-auto max-w-7xl px-4 py-10">
      <p className="mb-4 text-sm text-[var(--muted)]">
        <Link href="/dashboards" className="hover:text-[var(--foreground)]">
          Dashboards
        </Link>
        <span aria-hidden="true"> / </span>
        <span>{dashboard.name}</span>
      </p>
      <DashboardBuilder
        initial={toClientJson(dashboard) as never}
        initialMetrics={toClientJson(metrics)}
        projects={toClientJson(projects)}
      />
    </section>
  );
}
