import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/form-controls";
import { LoadingBlock } from "@/components/loading-block";
import { PageHeader } from "@/components/page-header";
import { getDb } from "@/lib/db";

export const metadata = { title: "Products" };

async function ProductsTable() {
  const prisma = await getDb();
  const products = await prisma.product.findMany({
    orderBy: { name: "asc" },
    include: {
      organisation: { select: { id: true, name: true } },
      _count: { select: { projects: true } },
    },
  });

  if (products.length === 0) {
    return (
      <EmptyState>
        No products yet.{" "}
        <Link href="/products/new" className="text-[var(--brand)] hover:underline">
          Create the first product
        </Link>
        .
      </EmptyState>
    );
  }

  return (
    <div className="overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--surface)]">
      <table className="min-w-full text-left text-sm">
        <thead className="border-b border-[var(--border)] bg-[var(--surface-hover)] text-[var(--muted)]">
          <tr>
            <th className="px-4 py-3 font-medium">Name</th>
            <th className="px-4 py-3 font-medium">Organisation</th>
            <th className="px-4 py-3 font-medium">Projects</th>
            <th className="px-4 py-3 font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {products.map((product) => (
            <tr key={product.id} className="border-b border-[var(--border)] last:border-0">
              <td className="px-4 py-3">
                <div className="font-medium text-[var(--foreground)]">{product.name}</div>
                {product.description ? (
                  <div className="mt-0.5 line-clamp-1 text-[var(--muted)]">
                    {product.description}
                  </div>
                ) : null}
              </td>
              <td className="px-4 py-3 text-[var(--muted)]">
                {product.organisation ? (
                  <Link
                    href={`/organisations/${product.organisation.id}/edit`}
                    className="text-[var(--brand)] hover:underline"
                  >
                    {product.organisation.name}
                  </Link>
                ) : (
                  "—"
                )}
              </td>
              <td className="px-4 py-3 text-[var(--muted)]">{product._count.projects}</td>
              <td className="px-4 py-3">
                <Link
                  href={`/products/${product.id}/edit`}
                  className="text-[var(--brand)] hover:underline"
                >
                  Edit
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function ProductsPage() {
  return (
    <section className="mx-auto max-w-5xl px-4 py-10">
      <PageHeader
        title="Products"
        description="Products linked to Product Development projects. Optionally owned by an organisation."
        actions={
          <Link
            href="/products/new"
            className="rounded-md bg-[var(--brand)] px-4 py-2 text-sm font-medium text-white hover:opacity-90"
          >
            New product
          </Link>
        }
      />
      <Suspense fallback={<LoadingBlock label="Loading products…" />}>
        <ProductsTable />
      </Suspense>
    </section>
  );
}
