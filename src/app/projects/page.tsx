import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/form-controls";
import { LoadingBlock } from "@/components/loading-block";
import { PageHeader } from "@/components/page-header";
import { ProjectCreateForm } from "@/components/project-create-form";
import { getDb } from "@/lib/db";

export const metadata = { title: "Projects" };

async function ProjectsTable() {
  const prisma = await getDb();
  const projects = await prisma.project.findMany({
    orderBy: { name: "asc" },
    include: {
      _count: { select: { stakeholders: true, members: true, issues: true } },
    },
  });

  if (projects.length === 0) {
    return (
      <EmptyState>No projects yet. Create one above to start linking stakeholders.</EmptyState>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)]">
      <table className="min-w-full text-left text-sm">
        <thead className="border-b border-[var(--border)] bg-[var(--surface-hover)] text-[var(--muted)]">
          <tr>
            <th className="px-4 py-3 font-medium">Key</th>
            <th className="px-4 py-3 font-medium">Name</th>
            <th className="px-4 py-3 font-medium">Stakeholders</th>
            <th className="px-4 py-3 font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {projects.map((project) => (
            <tr key={project.id} className="border-b border-[var(--border)] last:border-0">
              <td className="px-4 py-3 font-mono text-[var(--foreground)]">{project.key}</td>
              <td className="px-4 py-3">
                <div className="font-medium text-[var(--foreground)]">{project.name}</div>
                {project.description ? (
                  <div className="mt-0.5 line-clamp-1 text-[var(--muted)]">
                    {project.description}
                  </div>
                ) : null}
              </td>
              <td className="px-4 py-3 text-[var(--muted)]">{project._count.stakeholders}</td>
              <td className="px-4 py-3">
                <Link
                  href={`/projects/${project.id}/stakeholders`}
                  className="text-[var(--brand)] hover:underline"
                >
                  Manage stakeholders
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function ProjectsPage() {
  return (
    <section className="mx-auto max-w-5xl px-4 py-10">
      <PageHeader
        title="Projects"
        description="Create projects and open per-project stakeholder management. Full team/issue tooling comes in later MVP phases."
      />

      <div className="mb-8">
        <ProjectCreateForm />
      </div>

      <Suspense fallback={<LoadingBlock label="Loading projects…" />}>
        <ProjectsTable />
      </Suspense>
    </section>
  );
}
