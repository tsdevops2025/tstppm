import { OrganisationForm } from "@/components/organisation-form";
import { PageHeader } from "@/components/page-header";

export const metadata = { title: "New organisation" };

export default function NewOrganisationPage() {
  return (
    <section className="mx-auto max-w-5xl px-4 py-10">
      <PageHeader
        title="New organisation"
        description="Add a company or group that can be linked to stakeholders."
        breadcrumb={[
          { href: "/organisations", label: "Organisations" },
          { href: "/organisations/new", label: "New" },
        ]}
      />
      <OrganisationForm mode="create" />
    </section>
  );
}
