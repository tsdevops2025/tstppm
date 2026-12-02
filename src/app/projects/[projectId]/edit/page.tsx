import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LoadingBlock } from "@/components/loading-block";
import { PageHeader } from "@/components/page-header";
import { ProjectForm } from "@/components/project-form";
import { getDb } from "@/lib/db";
import type { ProjectMainRefKindValue } from "@/lib/stakeholders";

export const metadata = { title: "Edit project" };

type PageProps = {
  params: Promise<{ projectId: string }>;
};

async function EditProjectContent({ params }: PageProps) {
  const { projectId } = await params;
  const prisma = await getDb();

  const [project, projectTypes, organisations, products] = await Promise.all([
    prisma.project.findUnique({ where: { id: projectId } }),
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

  if (!project) notFound();

  return (
    <>
      <PageHeader
        title={`Edit ${project.key}`}
        description="Update project type and main organisation or product."
        breadcrumb={[
          { href: "/projects", label: "Projects" },
          { href: `/projects/${project.id}/edit`, label: project.key },
        ]}
      />
      <ProjectForm
        mode="edit"
        projectId={project.id}
        projectTypes={projectTypes.map((type) => ({
          ...type,
          mainRefKind: type.mainRefKind as ProjectMainRefKindValue,
        }))}
        organisations={organisations}
        products={products}
        initialValues={{
          key: project.key,
          name: project.name,
          description: project.description ?? "",
          projectTypeId: project.projectTypeId ?? "",
          organisationId: project.organisationId ?? "",
          productId: project.productId ?? "",
        }}
      />
    </>
  );
}

export default function EditProjectPage({ params }: PageProps) {
  return (
    <section className="mx-auto max-w-5xl px-4 py-10">
      <Suspense fallback={<LoadingBlock label="Loading project…" />}>
        <EditProjectContent params={params} />
      </Suspense>
    </section>
  );
}
