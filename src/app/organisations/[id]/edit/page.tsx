import { notFound } from "next/navigation";
import { Suspense } from "react";
import { OrganisationForm } from "@/components/organisation-form";
import { LoadingBlock } from "@/components/loading-block";
import { PageHeader } from "@/components/page-header";
import { getDb } from "@/lib/db";

export const metadata = { title: "Edit organisation" };

type PageProps = {
  params: Promise<{ id: string }>;
};

async function EditOrganisationContent({ params }: PageProps) {
  const { id } = await params;
  const prisma = await getDb();
  const [organisation, tags] = await Promise.all([
    prisma.organisation.findUnique({
      where: { id },
      include: { typeTags: true },
    }),
    prisma.organisationTypeTag.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);
  if (!organisation) notFound();

  return (
    <>
      <PageHeader
        title={`Edit ${organisation.name}`}
        description="Update organisation details, type tags, or remove it from the directory."
        breadcrumb={[
          { href: "/organisations", label: "Organisations" },
          { href: `/organisations/${organisation.id}/edit`, label: organisation.name },
        ]}
      />
      <OrganisationForm
        mode="edit"
        organisationId={organisation.id}
        tags={tags}
        initialValues={{
          name: organisation.name,
          description: organisation.description ?? "",
          website: organisation.website ?? "",
          tagIds: organisation.typeTags.map((link) => link.tagId),
        }}
      />
    </>
  );
}

export default function EditOrganisationPage({ params }: PageProps) {
  return (
    <section className="mx-auto max-w-5xl px-4 py-10">
      <Suspense fallback={<LoadingBlock label="Loading organisation…" />}>
        <EditOrganisationContent params={params} />
      </Suspense>
    </section>
  );
}
