import { ProjectHubNav } from "@/components/project-hub-nav";
import { RegisterPanel } from "@/components/register-panel";
import { getDb } from "@/lib/db";
import { loadProjectOr404, toClientJson } from "@/lib/project-hub";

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
        initialItems={toClientJson(
          budgetLines.map((line) => ({
            ...line,
            amount: line.amount.toString(),
            amountLabel: `${money(line.amount.toString())} ${line.currency ?? ""}`.trim(),
            wbs: line.wbsItem?.code ?? "—",
          })),
        )}
        columns={[
          { key: "name", label: "Name" },
          { key: "amountLabel", label: "Amount" },
          { key: "category", label: "Category" },
          { key: "wbs", label: "WBS" },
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
        initialItems={toClientJson(
          expenses.map((item) => ({
            ...item,
            amount: item.amount.toString(),
            amountLabel: `${money(item.amount.toString())} ${item.currency ?? ""}`.trim(),
          })),
        )}
        columns={[
          { key: "title", label: "Title" },
          { key: "amountLabel", label: "Amount" },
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
        initialItems={toClientJson(
          invoices.map((item) => ({
            ...item,
            amount: item.amount.toString(),
            amountLabel: `${money(item.amount.toString())} ${item.currency ?? ""}`.trim(),
          })),
        )}
        columns={[
          { key: "vendorName", label: "Vendor" },
          { key: "invoiceNo", label: "Invoice #" },
          { key: "amountLabel", label: "Amount" },
          { key: "status", label: "Status" },
        ]}
      />
    </section>
  );
}
