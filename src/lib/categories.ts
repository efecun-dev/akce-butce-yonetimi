import "server-only";
import type { CategoryKind, Prisma, WorkspaceType } from "@/generated/prisma/client";
import { getDb } from "@/lib/db";
import { defaultCategories } from "@/lib/default-categories";

export type CategorySummary = {
  id: string;
  name: string;
  kind: CategoryKind;
  color: string | null;
  icon: string | null;
};

export type CategoryNode = CategorySummary & { children: CategorySummary[] };

/** Alanın kategorileri: gelir ve gider ayrı, alt kategoriler üstlerinin altında */
export async function listCategories(workspaceId: string) {
  const rows = await getDb().category.findMany({
    where: { workspaceId, isArchived: false },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }, { id: "asc" }],
    select: { id: true, name: true, kind: true, color: true, icon: true, parentId: true },
  });

  const toSummary = ({ id, name, kind, color, icon }: (typeof rows)[number]): CategorySummary => ({
    id,
    name,
    kind,
    color,
    icon,
  });
  const tree = (kind: CategoryKind): CategoryNode[] =>
    rows
      .filter((c) => c.kind === kind && c.parentId === null)
      .map((parent) => ({
        ...toSummary(parent),
        children: rows.filter((c) => c.parentId === parent.id).map(toSummary),
      }));

  return { income: tree("INCOME"), expense: tree("EXPENSE") };
}

/**
 * Alanın türüne göre başlangıç kategorilerini yazar. Çağıran, alanda kategori olmadığından emin olmalı.
 * Alan açma işlemiyle aynı transaction içinde çalışabilsin diye istemciyi dışarıdan alır.
 */
export async function insertDefaultCategories(
  db: Prisma.TransactionClient,
  workspaceId: string,
  type: WorkspaceType,
) {
  const set = defaultCategories[type];
  const parents = [
    ...set.income.map((c, sortOrder) => ({ ...c, kind: "INCOME" as const, sortOrder })),
    ...set.expense.map((c, sortOrder) => ({ ...c, kind: "EXPENSE" as const, sortOrder })),
  ];

  const created = await db.category.createManyAndReturn({
    data: parents.map(({ name, icon, color, kind, sortOrder }) => ({
      workspaceId,
      name,
      icon,
      color,
      kind,
      sortOrder,
    })),
    select: { id: true, name: true, kind: true },
  });
  const idOf = new Map(created.map((c) => [`${c.kind}:${c.name}`, c.id]));

  await db.category.createMany({
    data: parents.flatMap(({ name, kind, color, children = [] }) =>
      children.map((child, sortOrder) => ({
        workspaceId,
        parentId: idOf.get(`${kind}:${name}`),
        name: child.name,
        icon: child.icon,
        color,
        kind,
        sortOrder,
      })),
    ),
  });
}
