import Link from "next/link";
import { ProjectHubNav } from "@/components/project-hub-nav";
import { RegisterPanel } from "@/components/register-panel";
import { getDb } from "@/lib/db";
import { loadProjectOr404 } from "@/lib/project-hub";

export const instant = false;

type PageProps = { params: Promise<{ projectId: string }> };

export async function generateMetadata({ params }: PageProps) {
  const { projectId } = await params;
  const project = await loadProjectOr404(projectId);
  return { title: `${project.key} · Communications` };
}

export default async function CommunicationsPage({ params }: PageProps) {
  const { projectId } = await params;
  const project = await loadProjectOr404(projectId);
  const prisma = await getDb();
  const [comms, weekly, stakeholderCount] = await Promise.all([
    prisma.commsPlanEntry.findMany({
      where: { projectId },
      orderBy: { createdAt: "asc" },
    }),
    prisma.weeklyStatusStub.findMany({
      where: { projectId },
      orderBy: { createdAt: "desc" },
    }),
    prisma.projectStakeholder.count({ where: { projectId } }),
  ]);

  return (
    <section className="mx-auto max-w-6xl space-y-10 px-4 py-10">
      <ProjectHubNav
        projectId={project.id}
        projectKey={project.key}
        projectName={project.name}
        active="communications"
      />

      <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4">
        <h2 className="text-lg font-semibold text-[var(--foreground)]">
          Stakeholder register
        </h2>
        <p className="mt-1 text-sm text-[var(--muted)]">
          {stakeholderCount} linked stakeholder{stakeholderCount === 1 ? "" : "s"}. Manage
          power/interest and engagement on the dedicated register page.
        </p>
        <Link
          href={`/projects/${project.id}/stakeholders`}
          className="mt-3 inline-block text-sm text-[var(--brand)] hover:underline"
        >
          Open stakeholder register →
        </Link>
      </div>

      <RegisterPanel
        projectId={project.id}
        kind="comms-plan"
        title="Communications plan"
        fields={[
          { name: "audience", label: "Audience", required: true },
          { name: "message", label: "Message", type: "textarea" },
          { name: "channel", label: "Channel" },
          { name: "frequency", label: "Frequency" },
          { name: "owner", label: "Owner" },
          { name: "notes", label: "Notes", type: "textarea" },
        ]}
        initialItems={comms as unknown as Record<string, unknown>[]}
        columns={[
          { key: "audience", label: "Audience" },
          { key: "channel", label: "Channel" },
          { key: "frequency", label: "Frequency" },
          { key: "owner", label: "Owner" },
        ]}
      />

      <RegisterPanel
        projectId={project.id}
        kind="weekly-status"
        title="Weekly status stubs"
        fields={[
          { name: "weekLabel", label: "Week label", required: true },
          { name: "summary", label: "Summary", type: "textarea" },
          { name: "accomplishments", label: "Accomplishments", type: "textarea" },
          { name: "plans", label: "Plans", type: "textarea" },
          { name: "blockers", label: "Blockers", type: "textarea" },
        ]}
        initialItems={weekly as unknown as Record<string, unknown>[]}
        columns={[
          { key: "weekLabel", label: "Week" },
          { key: "summary", label: "Summary" },
          { key: "blockers", label: "Blockers" },
        ]}
      />
    </section>
  );
}
