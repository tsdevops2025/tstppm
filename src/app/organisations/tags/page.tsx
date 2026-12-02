import { Suspense } from "react";
import { LoadingBlock } from "@/components/loading-block";
import { OrganisationTagsManager } from "@/components/organisation-tags-manager";
import { PageHeader } from "@/components/page-header";
import { getDb } from "@/lib/db";

export const metadata = { title: "Organisation type tags" };

async function TagsContent() {
  const prisma = await getDb();
  const tags = await prisma.organisationTypeTag.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { organisations: true } } },
  });
  return <OrganisationTagsManager initialTags={tags} />;
}

export default function OrganisationTagsPage() {
  return (
    <section className="mx-auto max-w-5xl px-4 py-10">
      <PageHeader
        title="Organisation type tags"
        description="Manage tags such as Internal, Customer, Vendor, Partner, and Regulatory. Assign multiple tags to each organisation."
        breadcrumb={[
          { href: "/organisations", label: "Organisations" },
          { href: "/organisations/tags", label: "Tags" },
        ]}
      />
      <Suspense fallback={<LoadingBlock label="Loading tags…" />}>
        <TagsContent />
      </Suspense>
    </section>
  );
}
