import { getDb } from "@/lib/db";
import { notFound } from "next/navigation";

export async function loadProjectOr404(projectId: string) {
  const prisma = await getDb();
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: {
      id: true,
      key: true,
      name: true,
      description: true,
      projectType: { select: { name: true } },
      organisation: { select: { name: true } },
      product: { select: { name: true } },
    },
  });
  if (!project) notFound();
  return project;
}

/**
 * Convert Prisma / Date / Decimal graphs into JSON-safe props for Client Components.
 * RSC cannot pass Date, Decimal, or other class instances across the server→client boundary.
 */
export function toClientJson<T>(value: T): T {
  return JSON.parse(
    JSON.stringify(value, (_key, current) => {
      if (current == null) return current;
      if (typeof current === "bigint") return current.toString();
      if (typeof current === "object" && typeof (current as { toJSON?: unknown }).toJSON === "function") {
        return (current as { toJSON: () => unknown }).toJSON();
      }
      // Prisma Decimal / decimal.js without a working toJSON path
      if (
        typeof current === "object" &&
        "s" in (current as object) &&
        "e" in (current as object) &&
        "d" in (current as object) &&
        typeof (current as { toString?: unknown }).toString === "function"
      ) {
        return (current as { toString: () => string }).toString();
      }
      return current;
    }),
  ) as T;
}
