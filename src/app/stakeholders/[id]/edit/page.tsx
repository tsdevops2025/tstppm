import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LoadingBlock } from "@/components/loading-block";
import { PageHeader } from "@/components/page-header";
import { StakeholderForm } from "@/components/stakeholder-form";
import { getDb } from "@/lib/db";
import type { StakeholderClassificationValue } from "@/lib/stakeholders";

export const metadata = { title: "Edit stakeholder" };

type PageProps = {
  params: Promise<{ id: string }>;
};

async function EditStakeholderContent({ params }: PageProps) {
  const { id } = await params;
  const prisma = await getDb();
  const [stakeholder, organisations] = await Promise.all([
    prisma.stakeholder.findUnique({ where: { id } }),
    prisma.organisation.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  if (!stakeholder) notFound();

  return (
    <>
      <PageHeader
        title={`Edit ${stakeholder.name}`}
        description="Update identification details, classification, organisation link, or remove this stakeholder."
        breadcrumb={[
          { href: "/stakeholders", label: "Stakeholders" },
          { href: `/stakeholders/${stakeholder.id}/edit`, label: stakeholder.name },
        ]}
      />
      <StakeholderForm
        mode="edit"
        stakeholderId={stakeholder.id}
        organisations={organisations}
        initialValues={{
          name: stakeholder.name,
          email: stakeholder.email ?? "",
          phone: stakeholder.phone ?? "",
          title: stakeholder.title ?? "",
          notes: stakeholder.notes ?? "",
          classification: stakeholder.classification as StakeholderClassificationValue,
          organisationId: stakeholder.organisationId ?? "",
        }}
      />
    </>
  );
}

export default function EditStakeholderPage({ params }: PageProps) {
  return (
    <section className="mx-auto max-w-5xl px-4 py-10">
      <Suspense fallback={<LoadingBlock label="Loading stakeholder…" />}>
        <EditStakeholderContent params={params} />
      </Suspense>
    </section>
  );
}
