import "server-only";
import { fromKurus, toKurus } from "@/lib/account-balance";
import type { BudgetInput } from "@/lib/budget-schema";
import { budgetStatus, DEFAULT_THRESHOLD, type BudgetStatus } from "@/lib/budget-status";
import { getDb } from "@/lib/db";
import type { DateKey } from "@/lib/calendar";
import { formatMoney, formatMonth } from "@/lib/format";
import { currentMonth, firstDay, monthOf, shiftMonth, type MonthKey } from "@/lib/month";

export type BudgetRow = {
  categoryId: string;
  name: string;
  icon: string | null;
  color: string | null;
  parentId: string | null;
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
  /** Harcama limitin bu yüzdesine ulaşınca uyarılır; 100 ise yalnızca aşılınca */
  alertThreshold: number;
  /** Limiti yoksa hep "ok" */
  status: BudgetStatus;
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
        budgets: {
          where: { month: monthDate(month) },
          select: { amount: true, alertThreshold: true },
        },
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
  const toRow = (category: Category, parent: Category | null): BudgetRow => {
    const budget = category.budgets.at(0);
    const spent = spentOn(category);
    const alertThreshold = budget?.alertThreshold ?? DEFAULT_THRESHOLD;
    return {
      categoryId: category.id,
      parentId: category.parentId,
      name: category.name,
      icon: category.icon,
      color: category.color,
      parentName: parent?.name ?? null,
      isArchived: category.isArchived || (parent?.isArchived ?? false),
      amount: budget?.amount.toFixed(2) ?? null,
      spent: fromKurus(spent),
      isNested: budget !== undefined && (parent?.budgets.length ?? 0) > 0,
      alertThreshold,
      status: budget ? budgetStatus(spent, toKurus(budget.amount), alertThreshold) : "ok",
    };
  };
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
  { categoryId, month, amount, alertThreshold }: BudgetInput,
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

  const data = { amount: fromKurus(amount), alertThreshold };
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

/** Önceki ayda limiti olup bu ayda olmayan, arşivde olmayan kategorilerin limitleri */
const copyableWhere = (workspaceId: string, month: MonthKey) => ({
  workspaceId,
  month: monthDate(shiftMonth(month, -1)),
  category: {
    isArchived: false,
    OR: [{ parentId: null }, { parent: { isArchived: false } }],
    budgets: { none: { month: monthDate(month) } },
  },
});

/** Önceki aydan kopyalanabilecek limit sayısı */
export const countCopyableBudgets = (workspaceId: string, month: MonthKey): Promise<number> =>
  getDb().budget.count({ where: copyableWhere(workspaceId, month) });

/**
 * Önceki ayın limitlerini uyarı eşikleriyle bu aya kopyalar. Bu ay konmuş limitlere dokunmaz.
 * Kopyalanan limit sayısını döner.
 */
export async function copyPreviousBudgets(workspaceId: string, month: MonthKey): Promise<number> {
  const db = getDb();
  const previous = await db.budget.findMany({
    where: copyableWhere(workspaceId, month),
    select: { categoryId: true, amount: true, alertThreshold: true },
  });
  const { count } = await db.budget.createMany({
    data: previous.map((budget) => ({ ...budget, workspaceId, month: monthDate(month) })),
    // Aynı anda elle konan limit ya da çift tıklama
    skipDuplicates: true,
  });
  return count;
}

export type BudgetAlert = { status: "near" | "over"; text: string };

/**
 * Gider girilince gösterilecek uyarı: kategorinin ya da üst kategorisinin limiti o ay eşiğe
 * ulaştıysa. İkisi birden ulaştıysa aşılan, yoksa kategorinin kendisi yazılır.
 */
export async function getBudgetAlert(
  workspaceId: string,
  categoryId: string,
  date: DateKey,
): Promise<BudgetAlert | null> {
  const month = monthOf(date);
  const { budgeted, unbudgeted } = await listBudgets(workspaceId, month);
  const own = [...budgeted, ...unbudgeted].find((row) => row.categoryId === categoryId);
  const related = [own, budgeted.find((row) => row.categoryId === own?.parentId)];
  const row =
    related.find((r) => r?.status === "over") ?? related.find((r) => r?.status === "near");
  if (!row || row.status === "ok") return null;

  const name = month === currentMonth() ? row.name : `${row.name}, ${formatMonth(firstDay(month))}`;
  const left = toKurus(row.amount) - toKurus(row.spent);
  const detail =
    left < 0
      ? `limit ${formatMoney(fromKurus(-left))} aşıldı`
      : left === 0
        ? "limit doldu"
        : `limite ${formatMoney(fromKurus(left))} kaldı`;
  return { status: row.status, text: `${name}: ${detail}` };
}
