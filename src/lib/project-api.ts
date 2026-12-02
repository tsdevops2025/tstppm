import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function requireProject(projectId: string) {
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    select: { id: true, key: true, name: true },
  });
  return project;
}

export function jsonError(message: string, status: number, details?: unknown) {
  return NextResponse.json(
    details === undefined ? { error: message } : { error: message, details },
    { status },
  );
}

export async function nextChangeRequestNumber(projectId: string): Promise<number> {
  const last = await prisma.changeRequest.findFirst({
    where: { projectId },
    orderBy: { number: "desc" },
    select: { number: true },
  });
  return (last?.number ?? 0) + 1;
}
