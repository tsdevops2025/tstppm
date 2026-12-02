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

export const PROJECT_MAIN_REF_KINDS = ["ORGANISATION", "PRODUCT", "NONE"] as const;
export type ProjectMainRefKindValue = (typeof PROJECT_MAIN_REF_KINDS)[number];

export const projectMainRefKindLabels: Record<ProjectMainRefKindValue, string> = {
  ORGANISATION: "Organisation",
  PRODUCT: "Product",
  NONE: "None",
};

export const STAKEHOLDER_CLASSIFICATIONS = ["INTERNAL", "EXTERNAL"] as const;
export type StakeholderClassificationValue =
  (typeof STAKEHOLDER_CLASSIFICATIONS)[number];

export const stakeholderClassificationLabels: Record<
  StakeholderClassificationValue,
  string
> = {
  INTERNAL: "Internal",
  EXTERNAL: "External",
};

export const INFLUENCE_LEVELS = ["LOW", "MEDIUM", "HIGH"] as const;
export type InfluenceLevelValue = (typeof INFLUENCE_LEVELS)[number];

export const influenceLevelLabels: Record<InfluenceLevelValue, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
};

export const ENGAGEMENT_LEVELS = [
  "UNAWARE",
  "RESISTANT",
  "NEUTRAL",
  "SUPPORTIVE",
  "LEADING",
] as const;
export type EngagementLevelValue = (typeof ENGAGEMENT_LEVELS)[number];

export const engagementLevelLabels: Record<EngagementLevelValue, string> = {
  UNAWARE: "Unaware",
  RESISTANT: "Resistant",
  NEUTRAL: "Neutral",
  SUPPORTIVE: "Supportive",
  LEADING: "Leading",
};

/** Power/interest grid quadrant label (PMBOK). */
export function powerInterestQuadrant(
  power: InfluenceLevelValue,
  interest: InfluenceLevelValue,
): string {
  const highPower = power === "HIGH";
  const highInterest = interest === "HIGH";
  if (highPower && highInterest) return "Manage closely";
  if (highPower && !highInterest) return "Keep satisfied";
  if (!highPower && highInterest) return "Keep informed";
  return "Monitor";
}

/** Accept Prisma cuid() values and stable seed ids (e.g. pt_internal). */
const idSchema = z.string().trim().min(1).max(64);
const optionalId = z.union([z.literal(""), idSchema]).optional().nullable();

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
  tagIds: z.array(idSchema).optional().default([]),
});

export const organisationTagBodySchema = z.object({
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(500).optional().nullable(),
});

export const projectTypeBodySchema = z.object({
  name: z.string().trim().min(1).max(100),
  slug: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be lowercase kebab-case")
    .optional(),
  description: z.string().trim().max(500).optional().nullable(),
  mainRefKind: z.enum(PROJECT_MAIN_REF_KINDS).default("NONE"),
  sortOrder: z.number().int().min(0).max(9999).optional().default(100),
});

export const productBodySchema = z.object({
  name: z.string().trim().min(1).max(200),
  description: z.string().trim().max(2000).optional().nullable(),
  organisationId: optionalId,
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
  classification: z.enum(STAKEHOLDER_CLASSIFICATIONS).default("EXTERNAL"),
  organisationId: optionalId,
});

export const projectStakeholderBodySchema = z.object({
  stakeholderId: idSchema,
  role: z.enum(STAKEHOLDER_ROLES).default("OTHER"),
  notes: z.string().trim().max(2000).optional().nullable(),
  power: z.enum(INFLUENCE_LEVELS).default("MEDIUM"),
  interest: z.enum(INFLUENCE_LEVELS).default("MEDIUM"),
  currentEngagement: z.enum(ENGAGEMENT_LEVELS).default("NEUTRAL"),
  desiredEngagement: z.enum(ENGAGEMENT_LEVELS).default("SUPPORTIVE"),
  strategy: z.string().trim().max(4000).optional().nullable(),
});

export const projectStakeholderUpdateSchema = z.object({
  role: z.enum(STAKEHOLDER_ROLES).optional(),
  notes: z.string().trim().max(2000).optional().nullable(),
  power: z.enum(INFLUENCE_LEVELS).optional(),
  interest: z.enum(INFLUENCE_LEVELS).optional(),
  currentEngagement: z.enum(ENGAGEMENT_LEVELS).optional(),
  desiredEngagement: z.enum(ENGAGEMENT_LEVELS).optional(),
  strategy: z.string().trim().max(4000).optional().nullable(),
});

/** Portfolio keys: uppercase start, letters/digits, optional hyphen segments (e.g. NDB-SIGNAGE-UPGRADE-UAT). */
export const PROJECT_KEY_MAX = 64;
export const PROJECT_KEY_PATTERN = /^[A-Z][A-Z0-9]*(?:-[A-Z0-9]+)*$/;
export const PROJECT_KEY_HINT =
  "2–64 chars: uppercase letters/numbers, hyphens between segments (e.g. NDB-SIGNAGE-UAT)";

const projectKeySchema = z
  .string()
  .trim()
  .min(2, "Key must be at least 2 characters")
  .max(PROJECT_KEY_MAX, `Key must be at most ${PROJECT_KEY_MAX} characters`)
  .regex(PROJECT_KEY_PATTERN, PROJECT_KEY_HINT);

/** Empty string from forms is treated as omitted/null. */
const optionalDescription = z.preprocess(
  (value) => (typeof value === "string" && value.trim() === "" ? null : value),
  z.string().trim().max(2000).optional().nullable(),
);

export const projectCreateSchema = z.object({
  key: projectKeySchema,
  name: z.string().trim().min(1).max(200),
  description: optionalDescription,
  projectTypeId: optionalId,
  organisationId: optionalId,
  productId: optionalId,
});

export const projectUpdateSchema = z.object({
  name: z.string().trim().min(1).max(200),
  description: optionalDescription,
  projectTypeId: optionalId,
  organisationId: optionalId,
  productId: optionalId,
});

export function emptyToNull(value: string | null | undefined): string | null {
  if (value == null) return null;
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

type FlattenedZodError = {
  formErrors: string[];
  fieldErrors: Record<string, string[] | undefined>;
};

/** Build a single user-facing message from Zod flatten() output. */
export function formatValidationError(
  fallback: string,
  details?: FlattenedZodError | null,
): string {
  if (!details) return fallback;
  const fieldParts = Object.entries(details.fieldErrors).flatMap(([field, messages]) =>
    (messages ?? []).map((message) => `${field}: ${message}`),
  );
  const parts = [...details.formErrors, ...fieldParts];
  if (parts.length === 0) return fallback;
  return parts.join("; ");
}

export function slugify(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

type MainRefInput = {
  mainRefKind: ProjectMainRefKindValue;
  organisationId: string | null;
  productId: string | null;
};

/** Enforce main org/product based on project type mainRefKind. */
export function resolveProjectMainRefs(input: MainRefInput): {
  organisationId: string | null;
  productId: string | null;
  error?: string;
} {
  if (input.mainRefKind === "ORGANISATION") {
    if (!input.organisationId) {
      return {
        organisationId: null,
        productId: null,
        error: "Select a main organisation for this project type",
      };
    }
    return { organisationId: input.organisationId, productId: null };
  }
  if (input.mainRefKind === "PRODUCT") {
    if (!input.productId) {
      return {
        organisationId: null,
        productId: null,
        error: "Select a product for this project type",
      };
    }
    return { organisationId: null, productId: input.productId };
  }
  return { organisationId: null, productId: null };
}
