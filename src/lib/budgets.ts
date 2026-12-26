import "server-only";
import { fromKurus, toKurus } from "@/lib/account-balance";
import type { BudgetInput } from "@/lib/budget-schema";
import { getDb } from "@/lib/db";
import { firstDay, type MonthKey } from "@/lib/month";

export type BudgetRow = {
  categoryId: string;
  name: string;
  icon: string | null;
  color: string | null;
  /** Alt kategoride üst kategorinin adı */
  parentName: string | null;
  /** Kendisi ya da üst kategorisi arşivde */
  isArchived: boolean;
  /** "14000.00"; bu ay limit yoksa null */
  amount: string | null;
  /** Üst kategorinin de limiti var: bu limit onun içindedir, toplama ayrıca katılmaz */
  isNested: boolean;
};

export type MonthBudgets = {
  /** Limiti olanlar; alt kategori üstünün hemen ardından gelir */
  budgeted: BudgetRow[];
  /** Limiti olmayan, arşivde olmayan gider kategorileri */
  unbudgeted: BudgetRow[];
  total: string;
};

const monthDate = (month: MonthKey) => new Date(firstDay(month));

/** Alanın gider kategorileri ve verilen aydaki limitleri */
export async function listBudgets(workspaceId: string, month: MonthKey): Promise<MonthBudgets> {
  const categories = await getDb().category.findMany({
    where: { workspaceId, kind: "EXPENSE" },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }, { id: "asc" }],
    select: {
      id: true,
      parentId: true,
      name: true,
      icon: true,
      color: true,
      isArchived: true,
      budgets: { where: { month: monthDate(month) }, select: { amount: true } },
    },
  });
  type Category = (typeof categories)[number];

  const toRow = (category: Category, parent: Category | null): BudgetRow => ({
    categoryId: category.id,
    name: category.name,
    icon: category.icon,
    color: category.color,
    parentName: parent?.name ?? null,
    isArchived: category.isArchived || (parent?.isArchived ?? false),
    amount: category.budgets[0]?.amount.toFixed(2) ?? null,
    isNested: category.budgets.length > 0 && (parent?.budgets.length ?? 0) > 0,
  });
  const rows = categories
    .filter((c) => c.parentId === null)
    .flatMap((parent) => [
      toRow(parent, null),
      ...categories.filter((c) => c.parentId === parent.id).map((child) => toRow(child, parent)),
    ]);

  const budgeted = rows.filter((row) => row.amount !== null);
  const total = budgeted
    .filter((row) => !row.isNested)
    .reduce((sum, row) => sum + toKurus(row.amount), 0);
  return {
    budgeted,
    unbudgeted: rows.filter((row) => row.amount === null && !row.isArchived),
    total: fromKurus(total),
  };
}

/**
 * Kategorinin o aydaki limitini yazar; varsa değiştirir. Kategori bu alanın gider kategorisi
 * değilse ya da arşivdeyse false döner. Arşivdeki kategorinin eski limiti değiştirilebilir.
 */
export async function setBudget(
  workspaceId: string,
  { categoryId, month, amount }: BudgetInput,
): Promise<boolean> {
  const db = getDb();
  const date = monthDate(month);
  const category = await db.category.findFirst({
    where: {
      id: categoryId,
      workspaceId,
      kind: "EXPENSE",
      OR: [
        { isArchived: false, parentId: null },
        { isArchived: false, parent: { isArchived: false } },
        { budgets: { some: { month: date } } },
      ],
    },
    select: { id: true },
  });
  if (!category) return false;

  const data = { amount: fromKurus(amount) };
  await db.budget.upsert({
    where: { categoryId_month: { categoryId, month: date } },
    create: { ...data, workspaceId, categoryId, month: date },
    update: data,
  });
  return true;
}

/** Kategorinin o aydaki limitini kaldırır; işlemlere dokunmaz */
export async function removeBudget(workspaceId: string, categoryId: string, month: MonthKey) {
  await getDb().budget.deleteMany({ where: { workspaceId, categoryId, month: monthDate(month) } });
}
