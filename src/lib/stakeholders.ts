import { z } from "zod";

export const STAKEHOLDER_ROLES = [
  "SPONSOR",
  "CUSTOMER",
  "VENDOR",
  "PARTNER",
  "OTHER",
] as const;

export type StakeholderRoleValue = (typeof STAKEHOLDER_ROLES)[number];

export const stakeholderRoleLabels: Record<StakeholderRoleValue, string> = {
  SPONSOR: "Sponsor",
  CUSTOMER: "Customer",
  VENDOR: "Vendor",
  PARTNER: "Partner",
  OTHER: "Other",
};

export const organisationBodySchema = z.object({
  name: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000).optional().nullable(),
  website: z
    .string()
    .trim()
    .max(500)
    .optional()
    .nullable()
    .refine(
      (value) =>
        value == null ||
        value === "" ||
        /^https?:\/\//i.test(value) ||
        /^[\w.-]+\.[\w.-]+/.test(value),
      { message: "Website must look like a URL or domain" },
    ),
});

export const stakeholderBodySchema = z.object({
  name: z.string().trim().min(1).max(200),
  email: z
    .union([z.literal(""), z.string().trim().email().max(320)])
    .optional()
    .nullable(),
  phone: z.string().trim().max(60).optional().nullable(),
  title: z.string().trim().max(200).optional().nullable(),
  notes: z.string().trim().max(4000).optional().nullable(),
  organisationId: z
    .union([z.literal(""), z.string().cuid()])
    .optional()
    .nullable(),
});

export const projectStakeholderBodySchema = z.object({
  stakeholderId: z.string().cuid(),
  role: z.enum(STAKEHOLDER_ROLES).default("OTHER"),
  notes: z.string().trim().max(2000).optional().nullable(),
});

export const projectStakeholderUpdateSchema = z.object({
  role: z.enum(STAKEHOLDER_ROLES).optional(),
  notes: z.string().trim().max(2000).optional().nullable(),
});

export const projectCreateSchema = z.object({
  key: z
    .string()
    .trim()
    .min(2)
    .max(12)
    .regex(/^[A-Z][A-Z0-9]*$/, "Key must be uppercase letters/numbers"),
  name: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000).optional().nullable(),
});

export function emptyToNull(value: string | null | undefined): string | null {
  if (value == null) return null;
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}
