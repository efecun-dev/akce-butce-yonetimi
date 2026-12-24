import "server-only";
import { cache } from "react";
import type { AccountType } from "@/generated/prisma/client";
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
export type EntryResult = { ok: true } | { ok: false; errors: EntryErrors };

/** Gelir ya da gider kaydeder */
export async function createEntry(
  workspaceId: string,
  userId: string,
  entry: EntryInput,
): Promise<EntryResult> {
  const errors = await checkReferences(workspaceId, entry);
  if (errors) return { ok: false, errors };

  await getDb().transaction.create({
    data: { ...toEntryData(entry), workspaceId, createdById: userId },
  });
  return { ok: true };
}

/**
 * Gelir ya da gideri değiştirir; ekleyen kişi aynı kalır. İşlemin kendi hesabı ya da kategorisi
 * sonradan arşivlendiyse olduğu gibi bırakılabilir, arşivdeki başka birine geçilemez.
 */
export async function updateEntry(
  workspaceId: string,
  id: string,
  entry: EntryInput,
): Promise<EntryResult> {
  const db = getDb();
  const where = { id, workspaceId, type: { not: "TRANSFER" as const } };
  const current = await db.transaction.findFirst({
    where,
    select: { accountId: true, categoryId: true },
  });
  if (!current) return { ok: false, errors: { form: DELETED } };

  const errors = await checkReferences(workspaceId, entry, current);
  if (errors) return { ok: false, errors };

  // Denetim sırasında başkası silmiş olabilir
  const { count } = await db.transaction.updateMany({ where, data: toEntryData(entry) });
  return count > 0 ? { ok: true } : { ok: false, errors: { form: DELETED } };
}

const DELETED = "Bu işlem silinmiş; değişiklik kaydedilmedi.";

/** İşlemi kalıcı olarak siler; alanda böyle bir işlem yoksa false döner */
export async function deleteTransaction(workspaceId: string, id: string): Promise<boolean> {
  const { count } = await getDb().transaction.deleteMany({ where: { id, workspaceId } });
  return count > 0;
}

const toEntryData = ({ type, amount, date, accountId, categoryId, note }: EntryInput) => ({
  type,
  amount: fromKurus(amount),
  date: new Date(date),
  accountId,
  categoryId,
  note,
});

/**
 * Hesap ve kategorinin bu alana ait, açık ve türe uygun olduğunu denetler; formdan gelen kimliklere
 * güvenilmez. Düzenlemede işlemin şimdiki hesabı ve kategorisi arşivde olsa da geçerlidir.
 */
async function checkReferences(
  workspaceId: string,
  entry: EntryInput,
  current?: { accountId: string; categoryId: string | null },
): Promise<EntryErrors | null> {
  const db = getDb();
  const keepsAccount = entry.accountId === current?.accountId;
  const keepsCategory = entry.categoryId === current?.categoryId;
  const [account, category] = await Promise.all([
    db.financeAccount.findFirst({
      where: { id: entry.accountId, workspaceId, ...(!keepsAccount && { isArchived: false }) },
      select: { id: true },
    }),
    db.category.findFirst({
      where: {
        id: entry.categoryId,
        workspaceId,
        kind: entry.type,
        ...(!keepsCategory && {
          isArchived: false,
          OR: [{ parentId: null }, { parent: { isArchived: false } }],
        }),
      },
      select: { id: true },
    }),
  ]);
  if (account && category) return null;
  return {
    ...(!account && { accountId: "Bu hesap artık kullanılamıyor, başka hesap seç." }),
    ...(!category && { categoryId: "Bu kategori artık kullanılamıyor, başkasını seç." }),
  };
}
