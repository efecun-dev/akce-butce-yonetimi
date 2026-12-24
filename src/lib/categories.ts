import "server-only";
import { cache } from "react";
import type { CategoryKind, Prisma, WorkspaceType } from "@/generated/prisma/client";
import { getDb } from "@/lib/db";
import { defaultCategories } from "@/lib/default-categories";

export type CategorySummary = {
  id: string;
  parentId: string | null;
  name: string;
  kind: CategoryKind;
  color: string | null;
  icon: string | null;
  /** Arşivdekiler dahil alt kategori sayısı */
  childCount: number;
  /** Kendisinde ve alt kategorilerinde işlem, tekrar ya da bütçe yoksa silinebilir */
  canDelete: boolean;
};

export type CategoryNode = CategorySummary & { children: CategorySummary[] };
export type ArchivedCategory = CategorySummary & { parentName: string | null };

/**
 * Alanın kategorileri: gelir ve gider ayrı, alt kategoriler üstlerinin altında.
 * Arşivdeki üst kategorinin alt kategorileri de onunla birlikte arşivde sayılır.
 */
export const listCategories = cache(async (workspaceId: string) => {
  const rows = await getDb().category.findMany({
    where: { workspaceId },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }, { id: "asc" }],
    select: {
      id: true,
      parentId: true,
      name: true,
      kind: true,
      color: true,
      icon: true,
      isArchived: true,
      _count: { select: { transactions: true, recurring: true, budgets: true } },
    },
  });
  type Row = (typeof rows)[number];
  const childrenOf = (id: string) => rows.filter((c) => c.parentId === id);
  const isUnused = ({ _count }: Row) =>
    _count.transactions + _count.recurring + _count.budgets === 0;

  const toSummary = (row: Row): CategorySummary => {
    const { id, parentId, name, kind, color, icon } = row;
    const children = childrenOf(id);
    return {
      id,
      parentId,
      name,
      kind,
      color,
      icon,
      childCount: children.length,
      canDelete: [row, ...children].every(isUnused),
    };
  };
  const tree = (kind: CategoryKind): CategoryNode[] =>
    rows
      .filter((c) => c.kind === kind && c.parentId === null && !c.isArchived)
      .map((parent) => ({
        ...toSummary(parent),
        children: childrenOf(parent.id)
          .filter((c) => !c.isArchived)
          .map(toSummary),
      }));

  const archived: ArchivedCategory[] = [];
  for (const row of rows) {
    if (!row.isArchived) continue;
    const parent = rows.find((c) => c.id === row.parentId);
    // Üstü de arşivdeyse ayrıca listelenmez; üst kategori geri alınınca görünür
    if (parent?.isArchived) continue;
    archived.push({ ...toSummary(row), parentName: parent?.name ?? null });
  }

  return { income: tree("INCOME"), expense: tree("EXPENSE"), archived };
});

/** Alanın satırını kilitler: aynı alanın kategorilerini değiştiren işlemler sırayla çalışır */
export async function lockWorkspace(tx: Prisma.TransactionClient, workspaceId: string) {
  await tx.$queryRaw`SELECT 1 FROM "workspaces" WHERE "id" = ${workspaceId} FOR UPDATE`;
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
