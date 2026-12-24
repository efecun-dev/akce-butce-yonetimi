import "server-only";
import { cache } from "react";
import type { AccountType, TransactionType } from "@/generated/prisma/client";
import { fromKurus } from "@/lib/account-balance";
import { getDb } from "@/lib/db";
import type { EntryInput, EntryType } from "@/lib/transaction-schema";

export type AccountOption = { id: string; name: string; type: AccountType; color: string | null };
export type CategoryOption = {
  id: string;
  name: string;
  icon: string | null;
  color: string | null;
  /** Alt kategoride üst kategorinin adı */
  parentName: string | null;
};

export type EntryFormData = {
  accounts: AccountOption[];
  /** Ana kategori, hemen ardından alt kategorileri */
  categories: Record<EntryType, CategoryOption[]>;
  /** Kişinin son kullandığı hesap; yoksa ilk hesap */
  defaultAccountId: string | null;
};

/** İşlem formunun seçenekleri: arşivdeki hesap ve kategoriler yer almaz */
export const getEntryFormData = cache(
  async (workspaceId: string, userId: string): Promise<EntryFormData> => {
    const db = getDb();
    const [accounts, categories, last] = await Promise.all([
      db.financeAccount.findMany({
        where: { workspaceId, isArchived: false },
        orderBy: [{ createdAt: "asc" }, { id: "asc" }],
        select: { id: true, name: true, type: true, color: true },
      }),
      db.category.findMany({
        where: { workspaceId, isArchived: false },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }, { id: "asc" }],
        select: { id: true, parentId: true, name: true, kind: true, icon: true, color: true },
      }),
      db.transaction.findFirst({
        where: {
          workspaceId,
          createdById: userId,
          type: { not: "TRANSFER" },
          account: { isArchived: false },
        },
        orderBy: { createdAt: "desc" },
        select: { accountId: true },
      }),
    ]);

    const options = (kind: EntryType): CategoryOption[] =>
      categories
        .filter((c) => c.kind === kind && c.parentId === null)
        .flatMap((parent) => [
          { parent: null, category: parent },
          ...categories
            .filter((c) => c.parentId === parent.id)
            .map((category) => ({ parent: parent.name, category })),
        ])
        .map(({ parent, category: { id, name, icon, color } }) => ({
          id,
          name,
          icon,
          color,
          parentName: parent,
        }));

    return {
      accounts,
      categories: { EXPENSE: options("EXPENSE"), INCOME: options("INCOME") },
      defaultAccountId: last?.accountId ?? accounts[0]?.id ?? null,
    };
  },
);

export type EntryErrors = Partial<Record<keyof EntryInput | "form", string>>;

/**
 * Gelir ya da gider kaydeder. Hesap ve kategorinin bu alana ait, açık ve türe uygun olduğu burada
 * denetlenir; formdan gelen kimliklere güvenilmez.
 */
export async function createEntry(
  workspaceId: string,
  userId: string,
  { amount, date, ...entry }: EntryInput,
): Promise<{ ok: true } | { ok: false; errors: EntryErrors }> {
  const db = getDb();
  const [account, category] = await Promise.all([
    db.financeAccount.findFirst({
      where: { id: entry.accountId, workspaceId, isArchived: false },
      select: { id: true },
    }),
    db.category.findFirst({
      where: {
        id: entry.categoryId,
        workspaceId,
        kind: entry.type,
        isArchived: false,
        OR: [{ parentId: null }, { parent: { isArchived: false } }],
      },
      select: { id: true },
    }),
  ]);
  if (!account || !category) {
    return {
      ok: false,
      errors: {
        ...(!account && { accountId: "Bu hesap artık kullanılamıyor, başka hesap seç." }),
        ...(!category && { categoryId: "Bu kategori artık kullanılamıyor, başkasını seç." }),
      },
    };
  }

  await db.transaction.create({
    data: {
      ...entry,
      workspaceId,
      createdById: userId,
      amount: fromKurus(amount),
      date: new Date(date),
    },
  });
  return { ok: true };
}

export type TransactionSummary = {
  id: string;
  type: TransactionType;
  /** Her zaman artı: "250.00" */
  amount: string;
  /** "2026-12-24" */
  date: string;
  note: string | null;
  accountName: string;
  toAccountName: string | null;
  category: { name: string; icon: string | null; color: string | null } | null;
};

/** Alanın en yeni işlemleri: önce tarihe, aynı günde eklenme sırasına göre */
export async function listRecentTransactions(
  workspaceId: string,
  limit: number,
): Promise<TransactionSummary[]> {
  const rows = await getDb().transaction.findMany({
    where: { workspaceId },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }, { id: "desc" }],
    take: limit,
    select: {
      id: true,
      type: true,
      amount: true,
      date: true,
      note: true,
      account: { select: { name: true } },
      toAccount: { select: { name: true } },
      category: { select: { name: true, icon: true, color: true } },
    },
  });
  return rows.map(({ account, toAccount, amount, date, ...row }) => ({
    ...row,
    amount: amount.toFixed(2),
    date: date.toISOString().slice(0, 10),
    accountName: account.name,
    toAccountName: toAccount?.name ?? null,
  }));
}
