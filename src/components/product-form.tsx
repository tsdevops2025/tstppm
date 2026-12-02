"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import {
  DangerButton,
  FieldLabel,
  FormError,
  PrimaryButton,
  SecondaryButton,
  TextInput,
  TextSelect,
  TextTextarea,
} from "@/components/form-controls";

export type ProductFormValues = {
  name: string;
  description: string;
  organisationId: string;
};

type OrganisationOption = { id: string; name: string };

type ProductFormProps = {
  mode: "create" | "edit";
  productId?: string;
  organisations: OrganisationOption[];
  initialValues?: ProductFormValues;
};

const emptyValues: ProductFormValues = {
  name: "",
  description: "",
  organisationId: "",
};

export function ProductForm({
  mode,
  productId,
  organisations,
  initialValues = emptyValues,
}: ProductFormProps) {
  const router = useRouter();
  const [values, setValues] = useState(initialValues);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);

    try {
      const response = await fetch(
        mode === "create" ? "/api/products" : `/api/products/${productId}`,
        {
          method: mode === "create" ? "POST" : "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...values,
            organisationId: values.organisationId || null,
          }),
        },
      );
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Save failed");
        return;
      }
      router.push("/products");
      router.refresh();
    } catch {
      setError("Network error while saving product");
    } finally {
      setPending(false);
    }
  }

  async function onDelete() {
    if (!productId) return;
    if (!window.confirm("Delete this product? Projects must be unlinked first.")) {
      return;
    }
    setPending(true);
    setError(null);
    try {
      const response = await fetch(`/api/products/${productId}`, { method: "DELETE" });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error ?? "Delete failed");
        return;
      }
      router.push("/products");
      router.refresh();
    } catch {
      setError("Network error while deleting product");
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="mx-auto max-w-xl space-y-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5"
    >
      <div>
        <FieldLabel htmlFor="product-name">Name</FieldLabel>
        <TextInput
          id="product-name"
          required
          value={values.name}
          onChange={(event) => setValues((current) => ({ ...current, name: event.target.value }))}
        />
      </div>
      <div>
        <FieldLabel htmlFor="product-org">Owning organisation</FieldLabel>
        <TextSelect
          id="product-org"
          value={values.organisationId}
          onChange={(event) =>
            setValues((current) => ({ ...current, organisationId: event.target.value }))
          }
        >
          <option value="">No organisation</option>
          {organisations.map((org) => (
            <option key={org.id} value={org.id}>
              {org.name}
            </option>
          ))}
        </TextSelect>
      </div>
      <div>
        <FieldLabel htmlFor="product-description">Description</FieldLabel>
        <TextTextarea
          id="product-description"
          rows={4}
          value={values.description}
          onChange={(event) =>
            setValues((current) => ({ ...current, description: event.target.value }))
          }
        />
      </div>
      <FormError message={error} />
      <div className="flex flex-wrap gap-2">
        <PrimaryButton type="submit" disabled={pending}>
          {pending ? "Saving…" : mode === "create" ? "Create product" : "Save changes"}
        </PrimaryButton>
        <SecondaryButton type="button" disabled={pending} onClick={() => router.push("/products")}>
          Cancel
        </SecondaryButton>
        {mode === "edit" ? (
          <DangerButton type="button" disabled={pending} onClick={onDelete}>
            Delete
          </DangerButton>
        ) : null}
      </div>
    </form>
  );
}
