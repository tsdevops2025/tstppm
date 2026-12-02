import { Suspense } from "react";
import { LoadingBlock } from "@/components/loading-block";
import { OrganisationForm } from "@/components/organisation-form";
import { PageHeader } from "@/components/page-header";
import { getDb } from "@/lib/db";

export const metadata = { title: "New organisation" };

async function NewOrganisationForm() {
  const prisma = await getDb();
  const tags = await prisma.organisationTypeTag.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
  return <OrganisationForm mode="create" tags={tags} />;
}

export default function NewOrganisationPage() {
  return (
    <section className="mx-auto max-w-5xl px-4 py-10">
      <PageHeader
        title="New organisation"
        description="Add a company or group that can be linked to stakeholders, products, and projects."
        breadcrumb={[
          { href: "/organisations", label: "Organisations" },
          { href: "/organisations/new", label: "New" },
        ]}
      />
      <Suspense fallback={<LoadingBlock label="Loading form…" />}>
        <NewOrganisationForm />
      </Suspense>
    </section>
  );
}
