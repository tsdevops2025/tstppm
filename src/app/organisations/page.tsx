import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/form-controls";
import { LoadingBlock } from "@/components/loading-block";
import { PageHeader } from "@/components/page-header";
import { getDb } from "@/lib/db";

export const metadata = { title: "Organisations" };

async function OrganisationsTable() {
  const prisma = await getDb();
  const organisations = await prisma.organisation.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { stakeholders: true } } },
  });

  if (organisations.length === 0) {
    return (
      <EmptyState>
        No organisations yet.{" "}
        <Link href="/organisations/new" className="text-[var(--brand)] hover:underline">
          Create the first one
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
            <th className="px-4 py-3 font-medium">Website</th>
            <th className="px-4 py-3 font-medium">Stakeholders</th>
            <th className="px-4 py-3 font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {organisations.map((org) => (
            <tr key={org.id} className="border-b border-[var(--border)] last:border-0">
              <td className="px-4 py-3">
                <div className="font-medium text-[var(--foreground)]">{org.name}</div>
                {org.description ? (
                  <div className="mt-0.5 line-clamp-1 text-[var(--muted)]">{org.description}</div>
                ) : null}
              </td>
              <td className="px-4 py-3 text-[var(--muted)]">
                {org.website ? (
                  <a
                    href={org.website.startsWith("http") ? org.website : `https://${org.website}`}
                    className="text-[var(--brand)] hover:underline"
                    target="_blank"
                    rel="noreferrer"
                  >
                    {org.website}
                  </a>
                ) : (
                  "—"
                )}
              </td>
              <td className="px-4 py-3 text-[var(--muted)]">{org._count.stakeholders}</td>
              <td className="px-4 py-3">
                <Link
                  href={`/organisations/${org.id}/edit`}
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

export default function OrganisationsPage() {
  return (
    <section className="mx-auto max-w-5xl px-4 py-10">
      <PageHeader
        title="Organisations"
        description="Companies and groups that own or influence projects — customers, vendors, and partners."
        actions={
          <Link
            href="/organisations/new"
            className="rounded-md bg-[var(--brand)] px-4 py-2 text-sm font-medium text-white hover:opacity-90"
          >
            New organisation
          </Link>
        }
      />
      <Suspense fallback={<LoadingBlock label="Loading organisations…" />}>
        <OrganisationsTable />
      </Suspense>
    </section>
  );
}
