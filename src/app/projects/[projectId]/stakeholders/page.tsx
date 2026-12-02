import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LoadingBlock } from "@/components/loading-block";
import { PageHeader } from "@/components/page-header";
import { ProjectStakeholdersPanel } from "@/components/project-stakeholders-panel";
import { getDb } from "@/lib/db";
import type {
  EngagementLevelValue,
  InfluenceLevelValue,
  StakeholderClassificationValue,
  StakeholderRoleValue,
} from "@/lib/stakeholders";

export const metadata = { title: "Stakeholder register" };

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
        classification: true,
        organisation: { select: { id: true, name: true } },
      },
    }),
  ]);

  if (!project) notFound();

  const initialLinks = links.map((link) => ({
    id: link.id,
    role: link.role as StakeholderRoleValue,
    notes: link.notes,
    power: link.power as InfluenceLevelValue,
    interest: link.interest as InfluenceLevelValue,
    currentEngagement: link.currentEngagement as EngagementLevelValue,
    desiredEngagement: link.desiredEngagement as EngagementLevelValue,
    strategy: link.strategy,
    stakeholder: {
      ...link.stakeholder,
      classification: link.stakeholder.classification as StakeholderClassificationValue,
    },
  }));

  const availableStakeholders = stakeholders.map((person) => ({
    ...person,
    classification: person.classification as StakeholderClassificationValue,
  }));

  return (
    <>
      <PageHeader
        title={`${project.key} stakeholder register`}
        description={`PMBOK-style identification, power/interest, and engagement tracking for ${project.name}.`}
        breadcrumb={[
          { href: "/projects", label: "Projects" },
          {
            href: `/projects/${project.id}/stakeholders`,
            label: `${project.key} register`,
          },
        ]}
        actions={
          <div className="flex flex-wrap gap-2">
            <Link
              href={`/projects/${project.id}/edit`}
              className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--surface-hover)]"
            >
              Edit project
            </Link>
            <Link
              href="/stakeholders/new"
              className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--surface-hover)]"
            >
              New stakeholder
            </Link>
          </div>
        }
      />
      <ProjectStakeholdersPanel
        projectId={project.id}
        initialLinks={initialLinks}
        availableStakeholders={availableStakeholders}
      />
    </>
  );
}

export default function ProjectStakeholdersPage({ params }: PageProps) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-10">
      <Suspense fallback={<LoadingBlock label="Loading stakeholder register…" />}>
        <ProjectStakeholdersContent params={params} />
      </Suspense>
    </section>
  );
}
