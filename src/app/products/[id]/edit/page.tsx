import { notFound } from "next/navigation";
import { Suspense } from "react";
import { LoadingBlock } from "@/components/loading-block";
import { PageHeader } from "@/components/page-header";
import { ProductForm } from "@/components/product-form";
import { getDb } from "@/lib/db";

export const metadata = { title: "Edit product" };

type PageProps = {
  params: Promise<{ id: string }>;
};

async function EditProductContent({ params }: PageProps) {
  const { id } = await params;
  const prisma = await getDb();
  const [product, organisations] = await Promise.all([
    prisma.product.findUnique({ where: { id } }),
    prisma.organisation.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);
  if (!product) notFound();

  return (
    <>
      <PageHeader
        title={`Edit ${product.name}`}
        description="Update product details or remove it if unused by projects."
        breadcrumb={[
          { href: "/products", label: "Products" },
          { href: `/products/${product.id}/edit`, label: product.name },
        ]}
      />
      <ProductForm
        mode="edit"
        productId={product.id}
        organisations={organisations}
        initialValues={{
          name: product.name,
          description: product.description ?? "",
          organisationId: product.organisationId ?? "",
        }}
      />
    </>
  );
}

export default function EditProductPage({ params }: PageProps) {
  return (
    <section className="mx-auto max-w-5xl px-4 py-10">
      <Suspense fallback={<LoadingBlock label="Loading product…" />}>
        <EditProductContent params={params} />
      </Suspense>
    </section>
  );
}
