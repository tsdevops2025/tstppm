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
