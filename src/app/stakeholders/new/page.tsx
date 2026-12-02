import { Suspense } from "react";
import { LoadingBlock } from "@/components/loading-block";
import { PageHeader } from "@/components/page-header";
import { StakeholderForm } from "@/components/stakeholder-form";
import { getDb } from "@/lib/db";

export const metadata = { title: "New stakeholder" };

async function NewStakeholderForm() {
  const prisma = await getDb();
  const organisations = await prisma.organisation.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });

  return <StakeholderForm mode="create" organisations={organisations} />;
}

export default function NewStakeholderPage() {
  return (
    <section className="mx-auto max-w-5xl px-4 py-10">
      <PageHeader
        title="New stakeholder"
        description="Identify a person or contact. Classify as internal or external and optionally attach an organisation."
        breadcrumb={[
          { href: "/stakeholders", label: "Stakeholders" },
          { href: "/stakeholders/new", label: "New" },
        ]}
      />
      <Suspense fallback={<LoadingBlock label="Loading form…" />}>
        <NewStakeholderForm />
      </Suspense>
    </section>
  );
}
