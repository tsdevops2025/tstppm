import type { PrismaClient } from "@/generated/prisma/client";

type WbsSibling = { code: string; sortOrder: number };

/** Next sibling code under a parent (or root): 1, 2, … or 1.1, 1.2, … */
export function nextWbsCode(parentCode: string | null, siblings: WbsSibling[]): string {
  const nextIndex =
    siblings.reduce((max, item) => {
      const leaf = item.code.includes(".")
        ? Number(item.code.split(".").pop())
        : Number(item.code);
      return Number.isFinite(leaf) ? Math.max(max, leaf) : max;
    }, 0) + 1;

  return parentCode ? `${parentCode}.${nextIndex}` : String(nextIndex);
}

export async function allocateWbsCode(
  prisma: PrismaClient,
  projectId: string,
  parentId: string | null,
): Promise<{ code: string; sortOrder: number; parentCode: string | null }> {
  let parentCode: string | null = null;
  if (parentId) {
    const parent = await prisma.wbsItem.findFirst({
      where: { id: parentId, projectId },
      select: { id: true, code: true },
    });
    if (!parent) {
      throw new Error("PARENT_NOT_FOUND");
    }
    parentCode = parent.code;
  }

  const siblings = await prisma.wbsItem.findMany({
    where: { projectId, parentId: parentId ?? null },
    select: { code: true, sortOrder: true },
    orderBy: { sortOrder: "asc" },
  });

  const code = nextWbsCode(parentCode, siblings);
  const sortOrder =
    siblings.reduce((max, item) => Math.max(max, item.sortOrder), -1) + 1;
  return { code, sortOrder, parentCode };
}

/** True when any locked SCOPE baseline exists for the project. */
export async function isScopeBaselineLocked(
  prisma: PrismaClient,
  projectId: string,
): Promise<boolean> {
  const locked = await prisma.projectBaseline.findFirst({
    where: { projectId, kind: "SCOPE", locked: true },
    select: { id: true },
  });
  return Boolean(locked);
}

export type WbsTreeNode = {
  id: string;
  code: string;
  name: string;
  description: string | null;
  dictionaryDef: string | null;
  acceptanceCriteria: string | null;
  responsibleRole: string | null;
  parentId: string | null;
  sortOrder: number;
  changeRequestId: string | null;
  milestoneId: string | null;
  children: WbsTreeNode[];
};

export function buildWbsTree<T extends Omit<WbsTreeNode, "children">>(
  items: T[],
): WbsTreeNode[] {
  const byId = new Map<string, WbsTreeNode>();
  for (const item of items) {
    // Pick only serializable tree fields — Prisma rows also carry Date timestamps.
    byId.set(item.id, {
      id: item.id,
      code: item.code,
      name: item.name,
      description: item.description,
      dictionaryDef: item.dictionaryDef,
      acceptanceCriteria: item.acceptanceCriteria,
      responsibleRole: item.responsibleRole,
      parentId: item.parentId,
      sortOrder: item.sortOrder,
      changeRequestId: item.changeRequestId,
      milestoneId: item.milestoneId,
      children: [],
    });
  }
  const roots: WbsTreeNode[] = [];
  for (const node of byId.values()) {
    if (node.parentId && byId.has(node.parentId)) {
      byId.get(node.parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }
  const sortRecursive = (nodes: WbsTreeNode[]) => {
    nodes.sort((a, b) => a.sortOrder - b.sortOrder || a.code.localeCompare(b.code));
    for (const node of nodes) sortRecursive(node.children);
  };
  sortRecursive(roots);
  return roots;
}
