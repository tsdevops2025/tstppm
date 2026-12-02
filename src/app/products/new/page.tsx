import { Suspense } from "react";
import { LoadingBlock } from "@/components/loading-block";
import { PageHeader } from "@/components/page-header";
import { ProductForm } from "@/components/product-form";
import { getDb } from "@/lib/db";

export const metadata = { title: "New product" };

async function NewProductForm() {
  const prisma = await getDb();
  const organisations = await prisma.organisation.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
  return <ProductForm mode="create" organisations={organisations} />;
}

export default function NewProductPage() {
  return (
    <section className="mx-auto max-w-5xl px-4 py-10">
      <PageHeader
        title="New product"
        description="Add a product that Product Development projects can select as their main reference."
        breadcrumb={[
          { href: "/products", label: "Products" },
          { href: "/products/new", label: "New" },
        ]}
      />
      <Suspense fallback={<LoadingBlock label="Loading form…" />}>
        <NewProductForm />
      </Suspense>
    </section>
  );
}
