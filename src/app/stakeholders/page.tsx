import Link from "next/link";
import { Suspense } from "react";
import { EmptyState } from "@/components/form-controls";
import { LoadingBlock } from "@/components/loading-block";
import { PageHeader } from "@/components/page-header";
import { getDb } from "@/lib/db";
import {
  stakeholderClassificationLabels,
  type StakeholderClassificationValue,
} from "@/lib/stakeholders";

export const metadata = { title: "Stakeholders" };

async function StakeholdersTable() {
  const prisma = await getDb();
  const stakeholders = await prisma.stakeholder.findMany({
    orderBy: { name: "asc" },
    include: {
      organisation: { select: { id: true, name: true } },
      _count: { select: { projectLinks: true } },
    },
  });

  if (stakeholders.length === 0) {
    return (
      <EmptyState>
        No stakeholders yet.{" "}
        <Link href="/stakeholders/new" className="text-[var(--brand)] hover:underline">
          Add a contact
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
            <th className="px-4 py-3 font-medium">Classification</th>
            <th className="px-4 py-3 font-medium">Organisation</th>
            <th className="px-4 py-3 font-medium">Contact</th>
            <th className="px-4 py-3 font-medium">Projects</th>
            <th className="px-4 py-3 font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {stakeholders.map((person) => (
            <tr key={person.id} className="border-b border-[var(--border)] last:border-0">
              <td className="px-4 py-3">
                <div className="font-medium text-[var(--foreground)]">{person.name}</div>
                {person.title ? <div className="text-[var(--muted)]">{person.title}</div> : null}
              </td>
              <td className="px-4 py-3 text-[var(--muted)]">
                {
                  stakeholderClassificationLabels[
                    person.classification as StakeholderClassificationValue
                  ]
                }
              </td>
              <td className="px-4 py-3 text-[var(--muted)]">
                {person.organisation ? (
                  <Link
                    href={`/organisations/${person.organisation.id}/edit`}
                    className="text-[var(--brand)] hover:underline"
                  >
                    {person.organisation.name}
                  </Link>
                ) : (
                  "—"
                )}
              </td>
              <td className="px-4 py-3 text-[var(--muted)]">
                <div>{person.email || "—"}</div>
                {person.phone ? <div>{person.phone}</div> : null}
              </td>
              <td className="px-4 py-3 text-[var(--muted)]">{person._count.projectLinks}</td>
              <td className="px-4 py-3">
                <Link
                  href={`/stakeholders/${person.id}/edit`}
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

export default function StakeholdersPage() {
  return (
    <section className="mx-auto max-w-5xl px-4 py-10">
      <PageHeader
        title="Stakeholders"
        description="Identify people and contacts (internal or external). Link them to project registers for power/interest and engagement tracking."
        actions={
          <Link
            href="/stakeholders/new"
            className="rounded-md bg-[var(--brand)] px-4 py-2 text-sm font-medium text-white hover:opacity-90"
          >
            New stakeholder
          </Link>
        }
      />
      <Suspense fallback={<LoadingBlock label="Loading stakeholders…" />}>
        <StakeholdersTable />
      </Suspense>
    </section>
  );
}
