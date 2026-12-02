import Link from "next/link";
import { ProjectHubNav } from "@/components/project-hub-nav";
import { getDb } from "@/lib/db";
import { PMBOK_AREAS } from "@/lib/pmbok";
import { loadProjectOr404 } from "@/lib/project-hub";

export const instant = false;

type PageProps = { params: Promise<{ projectId: string }> };

export async function generateMetadata({ params }: PageProps) {
  const { projectId } = await params;
  const project = await loadProjectOr404(projectId);
  return { title: `${project.key} hub` };
}

export default async function ProjectHubPage({ params }: PageProps) {
  const { projectId } = await params;
  const project = await loadProjectOr404(projectId);
  const prisma = await getDb();

  const [
    teamCount,
    skillCount,
    wbsCount,
    riskCount,
    issueLogCount,
    milestoneCount,
    stakeholderCount,
    docCount,
  ] = await Promise.all([
    prisma.team.count({ where: { projectId } }),
    prisma.projectSkill.count({ where: { projectId } }),
    prisma.wbsItem.count({ where: { projectId } }),
    prisma.riskRegisterEntry.count({ where: { projectId } }),
    prisma.issueLogEntry.count({ where: { projectId } }),
    prisma.milestone.count({ where: { projectId } }),
    prisma.projectStakeholder.count({ where: { projectId } }),
    prisma.projectDocument.count({ where: { projectId } }),
  ]);

  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <ProjectHubNav
        projectId={project.id}
        projectKey={project.key}
        projectName={project.name}
        active="overview"
      />

      <div className="mb-8 flex flex-wrap gap-3 text-sm">
        <Link href={`/projects/${project.id}/edit`} className="text-[var(--brand)] hover:underline">
          Edit project
        </Link>
        <Link
          href={`/projects/${project.id}/stakeholders`}
          className="text-[var(--brand)] hover:underline"
        >
          Stakeholder register
        </Link>
        <Link
          href={`/projects/${project.id}/dashboards`}
          className="text-[var(--brand)] hover:underline"
        >
          Dashboards
        </Link>
      </div>

      <p className="mb-8 max-w-3xl text-[var(--muted)]">
        {project.description ??
          "Use the knowledge-area tabs for governance, scope/WBS, schedule, cost, quality, resources, communications, risks, and procurement."}
      </p>

      <div className="mb-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          ["Teams", teamCount],
          ["Project skills", skillCount],
          ["WBS items", wbsCount],
          ["Milestones", milestoneCount],
          ["Risks", riskCount],
          ["Issue log", issueLogCount],
          ["Stakeholders", stakeholderCount],
          ["Documents", docCount],
        ].map(([label, count]) => (
          <div
            key={String(label)}
            className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-3"
          >
            <div className="text-2xl font-semibold text-[var(--foreground)]">{count}</div>
            <div className="text-sm text-[var(--muted)]">{label}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {PMBOK_AREAS.map((area) => (
          <Link
            key={area.slug}
            href={`/projects/${project.id}/${area.slug}`}
            className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 transition hover:border-[var(--brand)] hover:bg-[var(--brand-soft)]"
          >
            <h2 className="font-semibold text-[var(--foreground)]">{area.label}</h2>
            <p className="mt-1 text-sm text-[var(--muted)]">{area.description}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
