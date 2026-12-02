import { ProjectHubNav } from "@/components/project-hub-nav";
import { RegisterPanel } from "@/components/register-panel";
import { getDb } from "@/lib/db";
import { loadProjectOr404 } from "@/lib/project-hub";

export const instant = false;

type PageProps = { params: Promise<{ projectId: string }> };

export async function generateMetadata({ params }: PageProps) {
  const { projectId } = await params;
  const project = await loadProjectOr404(projectId);
  return { title: `${project.key} · Cost` };
}

function money(value: unknown): string {
  if (value == null) return "—";
  return String(value);
}

export default async function CostPage({ params }: PageProps) {
  const { projectId } = await params;
  const project = await loadProjectOr404(projectId);
  const prisma = await getDb();
  const [budgetLines, expenses, invoices, wbsItems] = await Promise.all([
    prisma.budgetLine.findMany({
      where: { projectId },
      orderBy: { createdAt: "asc" },
      include: { wbsItem: { select: { code: true, name: true } } },
    }),
    prisma.expenseEntry.findMany({
      where: { projectId },
      orderBy: { createdAt: "desc" },
    }),
    prisma.invoiceLogEntry.findMany({
      where: { projectId },
      orderBy: { createdAt: "desc" },
    }),
    prisma.wbsItem.findMany({
      where: { projectId },
      orderBy: { code: "asc" },
      select: { id: true, code: true, name: true },
    }),
  ]);

  return (
    <section className="mx-auto max-w-6xl space-y-10 px-4 py-10">
      <ProjectHubNav
        projectId={project.id}
        projectKey={project.key}
        projectName={project.name}
        active="cost"
      />

      <RegisterPanel
        projectId={project.id}
        kind="budget-lines"
        title="Budget baseline lines"
        fields={[
          { name: "name", label: "Name", required: true },
          { name: "amount", label: "Amount", type: "number", required: true },
          { name: "currency", label: "Currency", placeholder: "USD" },
          { name: "category", label: "Category" },
          {
            name: "wbsItemId",
            label: "WBS link",
            type: "select",
            options: [
              { value: "", label: "None" },
              ...wbsItems.map((item) => ({
                value: item.id,
                label: `${item.code} — ${item.name}`,
              })),
            ],
          },
          { name: "notes", label: "Notes", type: "textarea" },
        ]}
        initialItems={budgetLines.map((line) => ({
          ...line,
          amount: line.amount.toString(),
        })) as unknown as Record<string, unknown>[]}
        columns={[
          { key: "name", label: "Name" },
          {
            key: "amount",
            label: "Amount",
            render: (item) => `${money(item.amount)} ${String(item.currency ?? "")}`,
          },
          { key: "category", label: "Category" },
          {
            key: "wbs",
            label: "WBS",
            render: (item) => {
              const wbs = item.wbsItem as { code?: string } | null;
              return wbs?.code ?? "—";
            },
          },
        ]}
      />

      <RegisterPanel
        projectId={project.id}
        kind="expenses"
        title="Expense / burn stubs"
        fields={[
          { name: "title", label: "Title", required: true },
          { name: "amount", label: "Amount", type: "number", required: true },
          { name: "currency", label: "Currency", placeholder: "USD" },
          { name: "category", label: "Category" },
          { name: "notes", label: "Notes", type: "textarea" },
        ]}
        initialItems={expenses.map((item) => ({
          ...item,
          amount: item.amount.toString(),
        })) as unknown as Record<string, unknown>[]}
        columns={[
          { key: "title", label: "Title" },
          {
            key: "amount",
            label: "Amount",
            render: (item) => `${money(item.amount)} ${String(item.currency ?? "")}`,
          },
          { key: "category", label: "Category" },
        ]}
      />

      <RegisterPanel
        projectId={project.id}
        kind="invoices"
        title="Invoice log stubs"
        fields={[
          { name: "vendorName", label: "Vendor" },
          { name: "invoiceNo", label: "Invoice #" },
          { name: "amount", label: "Amount", type: "number", required: true },
          { name: "currency", label: "Currency", placeholder: "USD" },
          { name: "status", label: "Status", placeholder: "logged" },
          { name: "notes", label: "Notes", type: "textarea" },
        ]}
        initialItems={invoices.map((item) => ({
          ...item,
          amount: item.amount.toString(),
        })) as unknown as Record<string, unknown>[]}
        columns={[
          { key: "vendorName", label: "Vendor" },
          { key: "invoiceNo", label: "Invoice #" },
          {
            key: "amount",
            label: "Amount",
            render: (item) => `${money(item.amount)} ${String(item.currency ?? "")}`,
          },
          { key: "status", label: "Status" },
        ]}
      />
    </section>
  );
}
