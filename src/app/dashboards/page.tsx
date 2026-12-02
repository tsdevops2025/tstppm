import { PageHeader } from "@/components/page-header";
import { DashboardList } from "@/components/dashboards/dashboard-list";
import { getDb } from "@/lib/db";
import { toClientJson } from "@/lib/project-hub";
import { ensureRoleTemplates, dashboardInclude } from "@/lib/dashboards/service";

export const metadata = { title: "Dashboards" };
export const instant = false;

export default async function DashboardsPage() {
  const prisma = await getDb();
  await ensureRoleTemplates();

  const [dashboards, projects] = await Promise.all([
    prisma.dashboard.findMany({
      orderBy: [{ isTemplate: "desc" }, { updatedAt: "desc" }],
      include: dashboardInclude,
    }),
    prisma.project.findMany({
      orderBy: { key: "asc" },
      select: { id: true, key: true, name: true },
    }),
  ]);

  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <PageHeader
        title="Dashboards"
        description="Widget-based analytics over WBS, schedule, issues, risks, costs, and resources — with role templates, drill-down, snapshots, and digest stubs."
      />
      <DashboardList
        initialDashboards={toClientJson(dashboards)}
        projects={toClientJson(projects)}
      />
    </section>
  );
}
