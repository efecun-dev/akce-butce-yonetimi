import "server-only";
import { fromKurus, toKurus } from "@/lib/account-balance";
import type { BudgetInput } from "@/lib/budget-schema";
import { getDb } from "@/lib/db";
import { firstDay, shiftMonth, type MonthKey } from "@/lib/month";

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
  /** O ayın gideri; ana kategoride alt kategoriler dahil. "9200.00" */
  spent: string;
  /** Üst kategorinin de limiti var: bu limit onun içindedir, toplama ayrıca katılmaz */
  isNested: boolean;
};

export type MonthBudgets = {
  /** Limiti olanlar; alt kategori üstünün hemen ardından gelir */
  budgeted: BudgetRow[];
  /** Limiti olmayan, arşivde olmayan gider kategorileri */
  unbudgeted: BudgetRow[];
  /** Limitlerin toplamı */
  total: string;
  /** Bu limitlerin kapsadığı harcama */
  totalSpent: string;
};

const monthDate = (month: MonthKey) => new Date(firstDay(month));

/** Kategorilerin o aydaki gideri (kuruş). İleri tarihliler dahil: bakiyeye de hemen yansırlar. */
async function monthSpending(workspaceId: string, month: MonthKey): Promise<Map<string, number>> {
  const groups = await getDb().transaction.groupBy({
    by: ["categoryId"],
    where: {
      workspaceId,
      type: "EXPENSE",
      date: { gte: monthDate(month), lt: monthDate(shiftMonth(month, 1)) },
    },
    _sum: { amount: true },
  });
  return new Map(groups.map((g) => [g.categoryId ?? "", toKurus(g._sum.amount)]));
}

/** Alanın gider kategorileri, verilen aydaki limitleri ve harcamaları */
export async function listBudgets(workspaceId: string, month: MonthKey): Promise<MonthBudgets> {
  const [categories, spending] = await Promise.all([
    getDb().category.findMany({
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
    }),
    monthSpending(workspaceId, month),
  ]);
  type Category = (typeof categories)[number];

  const childrenOf = (id: string) => categories.filter((c) => c.parentId === id);
  const spentOn = ({ id }: Category) =>
    [id, ...childrenOf(id).map((c) => c.id)].reduce(
      (sum, categoryId) => sum + (spending.get(categoryId) ?? 0),
      0,
    );
  const toRow = (category: Category, parent: Category | null): BudgetRow => ({
    categoryId: category.id,
    name: category.name,
    icon: category.icon,
    color: category.color,
    parentName: parent?.name ?? null,
    isArchived: category.isArchived || (parent?.isArchived ?? false),
    amount: category.budgets[0]?.amount.toFixed(2) ?? null,
    spent: fromKurus(spentOn(category)),
    isNested: category.budgets.length > 0 && (parent?.budgets.length ?? 0) > 0,
  });
  const rows = categories
    .filter((c) => c.parentId === null)
    .flatMap((parent) => [
      toRow(parent, null),
      ...childrenOf(parent.id).map((child) => toRow(child, parent)),
    ]);

  const budgeted = rows.filter((row) => row.amount !== null);
  // İç içe limitler üstlerinin içinde zaten sayıldı
  const counted = budgeted.filter((row) => !row.isNested);
  const sum = (key: "amount" | "spent") =>
    fromKurus(counted.reduce((total, row) => total + toKurus(row[key]), 0));
  return {
    budgeted,
    unbudgeted: rows.filter((row) => row.amount === null && !row.isArchived),
    total: sum("amount"),
    totalSpent: sum("spent"),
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
