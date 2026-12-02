"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  FieldLabel,
  FormError,
  PrimaryButton,
  SecondaryButton,
  TextInput,
  TextSelect,
  TextTextarea,
} from "@/components/form-controls";
import {
  formatValidationError,
  PROJECT_KEY_HINT,
  PROJECT_KEY_MAX,
  type ProjectMainRefKindValue,
} from "@/lib/stakeholders";

export type ProjectTypeOption = {
  id: string;
  name: string;
  mainRefKind: ProjectMainRefKindValue;
};

export type ProjectFormValues = {
  key: string;
  name: string;
  description: string;
  projectTypeId: string;
  organisationId: string;
  productId: string;
};

type NamedOption = { id: string; name: string };

type ProjectFormProps = {
  mode: "create" | "edit";
  projectId?: string;
  projectTypes: ProjectTypeOption[];
  organisations: NamedOption[];
  products: NamedOption[];
  initialValues?: ProjectFormValues;
};

const emptyValues: ProjectFormValues = {
  key: "",
  name: "",
  description: "",
  projectTypeId: "",
  organisationId: "",
  productId: "",
};

export function ProjectForm({
  mode,
  projectId,
  projectTypes,
  organisations,
  products,
  initialValues = emptyValues,
}: ProjectFormProps) {
  const router = useRouter();
  const [values, setValues] = useState(initialValues);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const selectedType = useMemo(
    () => projectTypes.find((type) => type.id === values.projectTypeId) ?? null,
    [projectTypes, values.projectTypeId],
  );

  const mainRefKind = selectedType?.mainRefKind ?? "NONE";
  const mainLabel =
    mainRefKind === "PRODUCT"
      ? "Product"
      : mainRefKind === "ORGANISATION"
        ? selectedType?.name === "Internal"
          ? "Main organisation"
          : "Customer organisation"
        : null;

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);

    try {
      const payload = {
        name: values.name.trim(),
        description: values.description.trim() === "" ? null : values.description.trim(),
        projectTypeId: values.projectTypeId || null,
        organisationId: mainRefKind === "ORGANISATION" ? values.organisationId || null : null,
        productId: mainRefKind === "PRODUCT" ? values.productId || null : null,
        ...(mode === "create" ? { key: values.key.toUpperCase().trim() } : {}),
      };

      if (mainRefKind === "ORGANISATION" && !payload.organisationId) {
        setError("Select a customer / main organisation for this project type");
        return;
      }
      if (mainRefKind === "PRODUCT" && !payload.productId) {
        setError("Select a product for this project type");
        return;
      }

      const response = await fetch(
        mode === "create" ? "/api/projects" : `/api/projects/${projectId}`,
        {
          method: mode === "create" ? "POST" : "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = await response.json();
      if (!response.ok) {
        setError(
          formatValidationError(data.error ?? "Save failed", data.details ?? null),
        );
        return;
      }

      if (mode === "create") {
        router.push(`/projects/${data.id}/stakeholders`);
      } else {
        router.push("/projects");
      }
      router.refresh();
    } catch {
      setError("Network error while saving project");
    } finally {
      setPending(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      className="space-y-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold text-[var(--foreground)]">
            {mode === "create" ? "Create project" : "Edit project"}
          </h2>
          <p className="text-sm text-[var(--muted)]">
            Type drives whether the main reference is an organisation or a product.
          </p>
        </div>
        <Link href="/project-types" className="text-sm text-[var(--brand)] hover:underline">
          Manage project types
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {mode === "create" ? (
          <div>
            <FieldLabel htmlFor="project-key">Key</FieldLabel>
            <TextInput
              id="project-key"
              required
              maxLength={PROJECT_KEY_MAX}
              placeholder="NDB-SIGNAGE-UAT"
              value={values.key}
              onChange={(event) =>
                setValues((current) => ({
                  ...current,
                  key: event.target.value.toUpperCase(),
                }))
              }
            />
            <p className="mt-1 text-xs text-[var(--muted)]">{PROJECT_KEY_HINT}</p>
          </div>
        ) : null}
        <div className={mode === "edit" ? "sm:col-span-2" : undefined}>
          <FieldLabel htmlFor="project-name">Name</FieldLabel>
          <TextInput
            id="project-name"
            required
            value={values.name}
            onChange={(event) =>
              setValues((current) => ({ ...current, name: event.target.value }))
            }
          />
        </div>
      </div>

      <div>
        <FieldLabel htmlFor="project-type">Project type</FieldLabel>
        <TextSelect
          id="project-type"
          value={values.projectTypeId}
          onChange={(event) =>
            setValues((current) => ({
              ...current,
              projectTypeId: event.target.value,
              organisationId: "",
              productId: "",
            }))
          }
        >
          <option value="">No type</option>
          {projectTypes.map((type) => (
            <option key={type.id} value={type.id}>
              {type.name}
            </option>
          ))}
        </TextSelect>
        {projectTypes.length === 0 ? (
          <p className="mt-1 text-xs text-[var(--muted)]">
            No project types yet.{" "}
            <Link href="/project-types" className="text-[var(--brand)] hover:underline">
              Add types
            </Link>{" "}
            (defaults ship with migration).
          </p>
        ) : null}
      </div>

      {mainRefKind === "ORGANISATION" ? (
        <div>
          <FieldLabel htmlFor="project-org">{mainLabel ?? "Main organisation"}</FieldLabel>
          <TextSelect
            id="project-org"
            required
            value={values.organisationId}
            onChange={(event) =>
              setValues((current) => ({ ...current, organisationId: event.target.value }))
            }
          >
            <option value="">Select organisation…</option>
            {organisations.map((org) => (
              <option key={org.id} value={org.id}>
                {org.name}
              </option>
            ))}
          </TextSelect>
        </div>
      ) : null}

      {mainRefKind === "PRODUCT" ? (
        <div>
          <FieldLabel htmlFor="project-product">Product</FieldLabel>
          <TextSelect
            id="project-product"
            required
            value={values.productId}
            onChange={(event) =>
              setValues((current) => ({ ...current, productId: event.target.value }))
            }
          >
            <option value="">Select product…</option>
            {products.map((product) => (
              <option key={product.id} value={product.id}>
                {product.name}
              </option>
            ))}
          </TextSelect>
          <p className="mt-1 text-xs text-[var(--muted)]">
            Missing a product?{" "}
            <Link href="/products/new" className="text-[var(--brand)] hover:underline">
              Create one
            </Link>
            .
          </p>
        </div>
      ) : null}

      <div>
        <FieldLabel htmlFor="project-description">Description (optional)</FieldLabel>
        <TextTextarea
          id="project-description"
          rows={3}
          placeholder="Optional summary"
          value={values.description}
          onChange={(event) =>
            setValues((current) => ({ ...current, description: event.target.value }))
          }
        />
      </div>

      <FormError message={error} />
      <div className="flex flex-wrap gap-2">
        <PrimaryButton type="submit" disabled={pending}>
          {pending ? "Saving…" : mode === "create" ? "Create project" : "Save changes"}
        </PrimaryButton>
        {mode === "edit" ? (
          <SecondaryButton type="button" disabled={pending} onClick={() => router.push("/projects")}>
            Cancel
          </SecondaryButton>
        ) : null}
      </div>
    </form>
  );
}
