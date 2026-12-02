import { z } from "zod";
import {
  DASHBOARD_SCOPES,
  DIGEST_CADENCES,
  DIGEST_CHANNELS,
  ROLE_TEMPLATES,
  WIDGET_TYPES,
} from "@/lib/dashboards/types";

export const dashboardCreateSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(2000).optional().nullable(),
  scope: z.enum(DASHBOARD_SCOPES).optional(),
  projectId: z.string().trim().min(1).optional().nullable(),
  portfolioId: z.string().trim().min(1).optional().nullable(),
  roleTemplate: z.enum(ROLE_TEMPLATES).optional(),
  isTemplate: z.boolean().optional(),
  layoutCols: z.number().int().min(4).max(24).optional(),
  /** Clone widgets from a role template or existing template dashboard id */
  fromTemplate: z.enum(["EXEC", "PM", "TEAM_LEAD"]).optional(),
  fromDashboardId: z.string().trim().min(1).optional(),
});

export const dashboardUpdateSchema = z.object({
  name: z.string().trim().min(1).max(120).optional(),
  description: z.string().trim().max(2000).optional().nullable(),
  roleTemplate: z.enum(ROLE_TEMPLATES).optional(),
  layoutCols: z.number().int().min(4).max(24).optional(),
  projectId: z.string().trim().min(1).optional().nullable(),
  portfolioId: z.string().trim().min(1).optional().nullable(),
  scope: z.enum(DASHBOARD_SCOPES).optional(),
});

export const widgetCreateSchema = z.object({
  widgetType: z.enum(WIDGET_TYPES),
  title: z.string().trim().min(1).max(120).optional(),
  groupKey: z.string().trim().max(80).optional().nullable(),
  x: z.number().int().min(1).max(24).optional(),
  y: z.number().int().min(1).max(200).optional(),
  w: z.number().int().min(1).max(24).optional(),
  h: z.number().int().min(1).max(24).optional(),
  config: z.record(z.string(), z.unknown()).optional().nullable(),
  narrative: z.string().max(8000).optional().nullable(),
  sortOrder: z.number().int().optional(),
});

export const widgetUpdateSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  groupKey: z.string().trim().max(80).optional().nullable(),
  x: z.number().int().min(1).max(24).optional(),
  y: z.number().int().min(1).max(200).optional(),
  w: z.number().int().min(1).max(24).optional(),
  h: z.number().int().min(1).max(24).optional(),
  config: z.record(z.string(), z.unknown()).optional().nullable(),
  narrative: z.string().max(8000).optional().nullable(),
  sortOrder: z.number().int().optional(),
  widgetType: z.enum(WIDGET_TYPES).optional(),
});

export const layoutUpdateSchema = z.object({
  widgets: z
    .array(
      z.object({
        id: z.string().min(1),
        x: z.number().int().min(1).max(24),
        y: z.number().int().min(1).max(200),
        w: z.number().int().min(1).max(24),
        h: z.number().int().min(1).max(24),
        sortOrder: z.number().int().optional(),
      }),
    )
    .min(1),
});

export const snapshotCreateSchema = z.object({
  label: z.string().trim().max(120).optional().nullable(),
});

export const digestCreateSchema = z.object({
  cadence: z.enum(DIGEST_CADENCES).optional(),
  channel: z.enum(DIGEST_CHANNELS).optional(),
  target: z.string().trim().max(240).optional().nullable(),
  enabled: z.boolean().optional(),
  notes: z.string().trim().max(2000).optional().nullable(),
});

export const exportStubSchema = z.object({
  format: z.enum(["PDF", "CSV", "EMAIL"]),
  target: z.string().trim().max(240).optional().nullable(),
});
