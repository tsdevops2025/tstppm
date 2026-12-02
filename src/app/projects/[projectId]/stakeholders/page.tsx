import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LoadingBlock } from "@/components/loading-block";
import { PageHeader } from "@/components/page-header";
import { ProjectStakeholdersPanel } from "@/components/project-stakeholders-panel";
import { getDb } from "@/lib/db";
import type { StakeholderRoleValue } from "@/lib/stakeholders";

export const metadata = { title: "Project stakeholders" };

type PageProps = {
  params: Promise<{ projectId: string }>;
};

async function ProjectStakeholdersContent({ params }: PageProps) {
  const { projectId } = await params;
  const prisma = await getDb();

  const [project, links, stakeholders] = await Promise.all([
    prisma.project.findUnique({
      where: { id: projectId },
      select: { id: true, key: true, name: true },
    }),
    prisma.projectStakeholder.findMany({
      where: { projectId },
      orderBy: [{ role: "asc" }, { createdAt: "asc" }],
      include: {
        stakeholder: {
          include: {
            organisation: { select: { id: true, name: true } },
          },
        },
      },
    }),
    prisma.stakeholder.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        email: true,
        organisation: { select: { id: true, name: true } },
      },
    }),
  ]);

  if (!project) notFound();

  const initialLinks = links.map((link) => ({
    id: link.id,
    role: link.role as StakeholderRoleValue,
    notes: link.notes,
    stakeholder: link.stakeholder,
  }));

  return (
    <>
      <PageHeader
        title={`${project.key} stakeholders`}
        description={`Manage sponsors, customers, vendors, and other contacts for ${project.name}.`}
        breadcrumb={[
          { href: "/projects", label: "Projects" },
          {
            href: `/projects/${project.id}/stakeholders`,
            label: `${project.key} stakeholders`,
          },
        ]}
        actions={
          <Link
            href="/stakeholders/new"
            className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--surface-hover)]"
          >
            New stakeholder
          </Link>
        }
      />
      <ProjectStakeholdersPanel
        projectId={project.id}
        initialLinks={initialLinks}
        availableStakeholders={stakeholders}
      />
    </>
  );
}

export default function ProjectStakeholdersPage({ params }: PageProps) {
  return (
    <section className="mx-auto max-w-5xl px-4 py-10">
      <Suspense fallback={<LoadingBlock label="Loading project stakeholders…" />}>
        <ProjectStakeholdersContent params={params} />
      </Suspense>
    </section>
  );
}
