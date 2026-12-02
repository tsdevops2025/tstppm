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
    include: {
      typeTags: { include: { tag: true } },
      _count: { select: { stakeholders: true } },
    },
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
            <th className="px-4 py-3 font-medium">Type tags</th>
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
              <td className="px-4 py-3">
                {org.typeTags.length === 0 ? (
                  <span className="text-[var(--muted)]">—</span>
                ) : (
                  <div className="flex flex-wrap gap-1">
                    {org.typeTags.map((link) => (
                      <span
                        key={link.tagId}
                        className="rounded border border-[var(--border)] px-2 py-0.5 text-xs text-[var(--muted)]"
                      >
                        {link.tag.name}
                      </span>
                    ))}
                  </div>
                )}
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
        description="Companies and groups that own or influence projects — customers, vendors, partners, and internal orgs. Assign multiple type tags per organisation."
        actions={
          <div className="flex flex-wrap gap-2">
            <Link
              href="/organisations/tags"
              className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-sm font-medium text-[var(--foreground)] hover:bg-[var(--surface-hover)]"
            >
              Manage tags
            </Link>
            <Link
              href="/organisations/new"
              className="rounded-md bg-[var(--brand)] px-4 py-2 text-sm font-medium text-white hover:opacity-90"
            >
              New organisation
            </Link>
          </div>
        }
      />
      <Suspense fallback={<LoadingBlock label="Loading organisations…" />}>
        <OrganisationsTable />
      </Suspense>
    </section>
  );
}
