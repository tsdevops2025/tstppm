"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  FieldLabel,
  FormError,
  PrimaryButton,
  TextInput,
  TextSelect,
  TextTextarea,
} from "@/components/form-controls";

type Vendor = { id: string; name: string };
type Sow = {
  id: string;
  title: string;
  status: string;
  value: string | null;
  currency: string;
  vendor: Vendor | null;
};
type Order = {
  id: string;
  poNumber: string | null;
  description: string | null;
  amount: string | null;
  currency: string;
  status: string;
  vendor: Vendor | null;
};

type SowPoPanelProps = {
  projectId: string;
  vendors: Vendor[];
  initialSows: Sow[];
  initialOrders: Order[];
};

export function SowPoPanel({
  projectId,
  vendors,
  initialSows,
  initialOrders,
}: SowPoPanelProps) {
  const router = useRouter();
  const [sows, setSows] = useState(initialSows);
  const [orders, setOrders] = useState(initialOrders);
  const [sowForm, setSowForm] = useState({ title: "", vendorId: "", value: "", status: "draft" });
  const [poForm, setPoForm] = useState({
    poNumber: "",
    description: "",
    vendorId: "",
    amount: "",
    status: "draft",
  });
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function createSow(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/projects/${projectId}/sows`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: sowForm.title,
          vendorId: sowForm.vendorId || null,
          value: sowForm.value === "" ? null : Number(sowForm.value),
          status: sowForm.status,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "SOW create failed");
        return;
      }
      setSows((current) => [
        {
          ...data,
          value: data.value?.toString?.() ?? data.value ?? null,
        },
        ...current,
      ]);
      setSowForm({ title: "", vendorId: "", value: "", status: "draft" });
      router.refresh();
    } catch {
      setError("Network error");
    } finally {
      setPending(false);
    }
  }

  async function createPo(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/projects/${projectId}/purchase-orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          poNumber: poForm.poNumber || null,
          description: poForm.description || null,
          vendorId: poForm.vendorId || null,
          amount: poForm.amount === "" ? null : Number(poForm.amount),
          status: poForm.status,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "PO create failed");
        return;
      }
      setOrders((current) => [
        {
          ...data,
          amount: data.amount?.toString?.() ?? data.amount ?? null,
        },
        ...current,
      ]);
      setPoForm({
        poNumber: "",
        description: "",
        vendorId: "",
        amount: "",
        status: "draft",
      });
      router.refresh();
    } catch {
      setError("Network error");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-8">
      <FormError message={error} />

      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-[var(--foreground)]">Statements of work</h2>
        <form
          onSubmit={createSow}
          className="grid gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 md:grid-cols-2"
        >
          <div>
            <FieldLabel htmlFor="sow-title">Title</FieldLabel>
            <TextInput
              id="sow-title"
              value={sowForm.title}
              required
              onChange={(event) =>
                setSowForm((current) => ({ ...current, title: event.target.value }))
              }
            />
          </div>
          <div>
            <FieldLabel htmlFor="sow-vendor">Vendor</FieldLabel>
            <TextSelect
              id="sow-vendor"
              value={sowForm.vendorId}
              onChange={(event) =>
                setSowForm((current) => ({ ...current, vendorId: event.target.value }))
              }
            >
              <option value="">None</option>
              {vendors.map((vendor) => (
                <option key={vendor.id} value={vendor.id}>
                  {vendor.name}
                </option>
              ))}
            </TextSelect>
          </div>
          <div>
            <FieldLabel htmlFor="sow-value">Value</FieldLabel>
            <TextInput
              id="sow-value"
              type="number"
              value={sowForm.value}
              onChange={(event) =>
                setSowForm((current) => ({ ...current, value: event.target.value }))
              }
            />
          </div>
          <div>
            <FieldLabel htmlFor="sow-status">Status</FieldLabel>
            <TextInput
              id="sow-status"
              value={sowForm.status}
              onChange={(event) =>
                setSowForm((current) => ({ ...current, status: event.target.value }))
              }
            />
          </div>
          <div className="md:col-span-2">
            <PrimaryButton type="submit" disabled={pending}>
              Add SOW
            </PrimaryButton>
          </div>
        </form>
        <ul className="space-y-2 text-sm">
          {sows.map((sow) => (
            <li
              key={sow.id}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-3"
            >
              <span className="font-medium text-[var(--foreground)]">{sow.title}</span>
              <span className="text-[var(--muted)]">
                {" "}
                · {sow.vendor?.name ?? "No vendor"} · {sow.status}
                {sow.value ? ` · ${sow.value} ${sow.currency}` : ""}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-semibold text-[var(--foreground)]">
          PO / delivery tracker stubs
        </h2>
        <form
          onSubmit={createPo}
          className="grid gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-4 md:grid-cols-2"
        >
          <div>
            <FieldLabel htmlFor="po-number">PO number</FieldLabel>
            <TextInput
              id="po-number"
              value={poForm.poNumber}
              onChange={(event) =>
                setPoForm((current) => ({ ...current, poNumber: event.target.value }))
              }
            />
          </div>
          <div>
            <FieldLabel htmlFor="po-vendor">Vendor</FieldLabel>
            <TextSelect
              id="po-vendor"
              value={poForm.vendorId}
              onChange={(event) =>
                setPoForm((current) => ({ ...current, vendorId: event.target.value }))
              }
            >
              <option value="">None</option>
              {vendors.map((vendor) => (
                <option key={vendor.id} value={vendor.id}>
                  {vendor.name}
                </option>
              ))}
            </TextSelect>
          </div>
          <div className="md:col-span-2">
            <FieldLabel htmlFor="po-desc">Description</FieldLabel>
            <TextTextarea
              id="po-desc"
              rows={2}
              value={poForm.description}
              onChange={(event) =>
                setPoForm((current) => ({
                  ...current,
                  description: event.target.value,
                }))
              }
            />
          </div>
          <div>
            <FieldLabel htmlFor="po-amount">Amount</FieldLabel>
            <TextInput
              id="po-amount"
              type="number"
              value={poForm.amount}
              onChange={(event) =>
                setPoForm((current) => ({ ...current, amount: event.target.value }))
              }
            />
          </div>
          <div>
            <FieldLabel htmlFor="po-status">Status</FieldLabel>
            <TextInput
              id="po-status"
              value={poForm.status}
              onChange={(event) =>
                setPoForm((current) => ({ ...current, status: event.target.value }))
              }
            />
          </div>
          <div className="md:col-span-2">
            <PrimaryButton type="submit" disabled={pending}>
              Add PO
            </PrimaryButton>
          </div>
        </form>
        <ul className="space-y-2 text-sm">
          {orders.map((order) => (
            <li
              key={order.id}
              className="rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-3"
            >
              <span className="font-medium text-[var(--foreground)]">
                {order.poNumber || "PO"}
              </span>
              <span className="text-[var(--muted)]">
                {" "}
                · {order.vendor?.name ?? "No vendor"} · {order.status}
                {order.amount ? ` · ${order.amount} ${order.currency}` : ""}
              </span>
              {order.description ? (
                <div className="mt-1 text-[var(--muted)]">{order.description}</div>
              ) : null}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
