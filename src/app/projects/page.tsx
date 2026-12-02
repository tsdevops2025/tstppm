import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/form-controls";
import { LoadingBlock } from "@/components/loading-block";
import { PageHeader } from "@/components/page-header";
import { ProjectForm } from "@/components/project-form";
import { getDb } from "@/lib/db";
import type { ProjectMainRefKindValue } from "@/lib/stakeholders";

export const metadata = { title: "Projects" };

async function ProjectCreateSection() {
  const prisma = await getDb();
  const [projectTypes, organisations, products] = await Promise.all([
    prisma.projectType.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true, mainRefKind: true },
    }),
    prisma.organisation.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.product.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  return (
    <ProjectForm
      mode="create"
      projectTypes={projectTypes.map((type) => ({
        ...type,
        mainRefKind: type.mainRefKind as ProjectMainRefKindValue,
      }))}
      organisations={organisations}
      products={products}
    />
  );
}

async function ProjectsTable() {
  const prisma = await getDb();
  const projects = await prisma.project.findMany({
    orderBy: { name: "asc" },
    include: {
      projectType: { select: { id: true, name: true } },
      organisation: { select: { id: true, name: true } },
      product: { select: { id: true, name: true } },
      _count: { select: { stakeholders: true, members: true, issues: true } },
    },
  });

  if (projects.length === 0) {
    return (
      <EmptyState>No projects yet. Create one above to start the stakeholder register.</EmptyState>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)]">
      <table className="min-w-full text-left text-sm">
        <thead className="border-b border-[var(--border)] bg-[var(--surface-hover)] text-[var(--muted)]">
          <tr>
            <th className="px-4 py-3 font-medium">Key</th>
            <th className="px-4 py-3 font-medium">Name</th>
            <th className="px-4 py-3 font-medium">Type</th>
            <th className="px-4 py-3 font-medium">Main</th>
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
              <td className="px-4 py-3 text-[var(--muted)]">
                {project.projectType?.name ?? "—"}
              </td>
              <td className="px-4 py-3 text-[var(--muted)]">
                {project.product?.name ?? project.organisation?.name ?? "—"}
              </td>
              <td className="px-4 py-3 text-[var(--muted)]">{project._count.stakeholders}</td>
              <td className="px-4 py-3">
                <div className="flex flex-col gap-1">
                  <Link
                    href={`/projects/${project.id}`}
                    className="font-medium text-[var(--brand)] hover:underline"
                  >
                    Open hub
                  </Link>
                  <Link
                    href={`/projects/${project.id}/edit`}
                    className="text-[var(--brand)] hover:underline"
                  >
                    Edit
                  </Link>
                  <Link
                    href={`/projects/${project.id}/stakeholders`}
                    className="text-[var(--brand)] hover:underline"
                  >
                    Stakeholder register
                  </Link>
                </div>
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
        description="Create projects with configurable types, then open the project hub for teams, WBS, and nine PMBOK knowledge areas."
        actions={
          <Link
            href="/project-types"
            className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--surface-hover)]"
          >
            Project types
          </Link>
        }
      />

      <div className="mb-8">
        <Suspense fallback={<LoadingBlock label="Loading create form…" />}>
          <ProjectCreateSection />
        </Suspense>
      </div>

      <Suspense fallback={<LoadingBlock label="Loading projects…" />}>
        <ProjectsTable />
      </Suspense>
    </section>
  );
}
