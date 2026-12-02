import { ProjectHubNav } from "@/components/project-hub-nav";
import { RegisterPanel } from "@/components/register-panel";
import { SowPoPanel } from "@/components/sow-po-panel";
import { getDb } from "@/lib/db";
import { loadProjectOr404 } from "@/lib/project-hub";

export const instant = false;

type PageProps = { params: Promise<{ projectId: string }> };

export async function generateMetadata({ params }: PageProps) {
  const { projectId } = await params;
  const project = await loadProjectOr404(projectId);
  return { title: `${project.key} · Procurement` };
}

export default async function ProcurementPage({ params }: PageProps) {
  const { projectId } = await params;
  const project = await loadProjectOr404(projectId);
  const prisma = await getDb();

  const [vendors, sows, orders] = await Promise.all([
    prisma.projectVendor.findMany({
      where: { projectId },
      orderBy: { name: "asc" },
    }),
    prisma.statementOfWork.findMany({
      where: { projectId },
      include: { vendor: { select: { id: true, name: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.purchaseOrderStub.findMany({
      where: { projectId },
      include: { vendor: { select: { id: true, name: true } } },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return (
    <section className="mx-auto max-w-6xl space-y-10 px-4 py-10">
      <ProjectHubNav
        projectId={project.id}
        projectKey={project.key}
        projectName={project.name}
        active="procurement"
      />

      <RegisterPanel
        projectId={project.id}
        kind="vendors"
        title="Vendor list"
        fields={[
          { name: "name", label: "Name", required: true },
          { name: "contact", label: "Contact" },
          { name: "email", label: "Email" },
          { name: "phone", label: "Phone" },
          { name: "notes", label: "Notes", type: "textarea" },
        ]}
        initialItems={vendors as unknown as Record<string, unknown>[]}
        columns={[
          { key: "name", label: "Name" },
          { key: "contact", label: "Contact" },
          { key: "email", label: "Email" },
        ]}
      />

      <SowPoPanel
        projectId={project.id}
        vendors={vendors.map((vendor) => ({ id: vendor.id, name: vendor.name }))}
        initialSows={sows.map((sow) => ({
          ...sow,
          value: sow.value?.toString() ?? null,
        }))}
        initialOrders={orders.map((order) => ({
          ...order,
          amount: order.amount?.toString() ?? null,
        }))}
      />
    </section>
  );
}
