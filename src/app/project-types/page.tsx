import { Suspense } from "react";
import { LoadingBlock } from "@/components/loading-block";
import { PageHeader } from "@/components/page-header";
import { ProjectTypesManager } from "@/components/project-types-manager";
import { getDb } from "@/lib/db";
import type { ProjectMainRefKindValue } from "@/lib/stakeholders";

export const metadata = { title: "Project types" };

async function ProjectTypesContent() {
  const prisma = await getDb();
  const types = await prisma.projectType.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { projects: true } } },
  });

  return (
    <ProjectTypesManager
      initialTypes={types.map((type) => ({
        ...type,
        mainRefKind: type.mainRefKind as ProjectMainRefKindValue,
      }))}
    />
  );
}

export default function ProjectTypesPage() {
  return (
    <section className="mx-auto max-w-5xl px-4 py-10">
      <PageHeader
        title="Project types"
        description="Configurable types such as Internal, Customer, and Product Development. Each type defines whether projects pick a main organisation or product."
        breadcrumb={[
          { href: "/projects", label: "Projects" },
          { href: "/project-types", label: "Types" },
        ]}
      />
      <Suspense fallback={<LoadingBlock label="Loading project types…" />}>
        <ProjectTypesContent />
      </Suspense>
    </section>
  );
}
