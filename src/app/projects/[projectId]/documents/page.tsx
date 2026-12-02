import { ProjectHubNav } from "@/components/project-hub-nav";
import { RegisterPanel } from "@/components/register-panel";
import { getDb } from "@/lib/db";
import { loadProjectOr404, toClientJson } from "@/lib/project-hub";

export const instant = false;

type PageProps = { params: Promise<{ projectId: string }> };

export async function generateMetadata({ params }: PageProps) {
  const { projectId } = await params;
  const project = await loadProjectOr404(projectId);
  return { title: `${project.key} · Documents` };
}

export default async function DocumentsPage({ params }: PageProps) {
  const { projectId } = await params;
  const project = await loadProjectOr404(projectId);
  const prisma = await getDb();
  const documents = await prisma.projectDocument.findMany({
    where: { projectId },
    orderBy: { createdAt: "desc" },
  });

  return (
    <section className="mx-auto max-w-6xl space-y-10 px-4 py-10">
      <ProjectHubNav
        projectId={project.id}
        projectKey={project.key}
        projectName={project.name}
        active="documents"
      />
      <RegisterPanel
        projectId={project.id}
        kind="documents"
        title="Project documents & checklists board"
        description="Stub board for document/checklist references. File upload comes later."
        fields={[
          { name: "title", label: "Title", required: true },
          { name: "category", label: "Category" },
          { name: "url", label: "URL / path" },
          { name: "notes", label: "Notes", type: "textarea" },
        ]}
        initialItems={toClientJson(
          documents.map((item) => ({
            ...item,
            checklistLabel: item.checklist ? "Yes" : "No",
          })),
        )}
        columns={[
          { key: "title", label: "Title" },
          { key: "category", label: "Category" },
          { key: "url", label: "URL" },
          { key: "checklistLabel", label: "Checklist?" },
        ]}
      />
    </section>
  );
}
