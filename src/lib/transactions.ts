import "server-only";
import { cache } from "react";
import type { AccountType, CategoryKind } from "@/generated/prisma/client";
import { fromKurus } from "@/lib/account-balance";
import { getDb } from "@/lib/db";
import type { EntryField, EntryInput } from "@/lib/transaction-schema";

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
  categories: Record<CategoryKind, CategoryOption[]>;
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

    const options = (kind: CategoryKind): CategoryOption[] =>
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

export type EntryErrors = Partial<Record<EntryField | "frequency" | "endDate" | "form", string>>;
export type EntryResult = { ok: true } | { ok: false; errors: EntryErrors };

/** Gelir, gider ya da transfer kaydeder */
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
 * İşlemi değiştirir; türü de değişebilir, ekleyen kişi aynı kalır. İşlemin kendi hesabı ya da
 * kategorisi sonradan arşivlendiyse olduğu gibi bırakılabilir, arşivdeki başka birine geçilemez.
 */
export async function updateEntry(
  workspaceId: string,
  id: string,
  entry: EntryInput,
): Promise<EntryResult> {
  const db = getDb();
  const where = { id, workspaceId };
  const current = await db.transaction.findFirst({
    where,
    select: { accountId: true, toAccountId: true, categoryId: true },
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

/** Türün kullanmadığı alan boşaltılır: tür değişince eski kategori ya da hedef hesap kalmasın */
export const toEntryData = (entry: EntryInput) => ({
  type: entry.type,
  amount: fromKurus(entry.amount),
  date: new Date(entry.date),
  accountId: entry.accountId,
  toAccountId: entry.type === "TRANSFER" ? entry.toAccountId : null,
  categoryId: entry.type === "TRANSFER" ? null : entry.categoryId,
  note: entry.note,
});

/**
 * Hesapların ve kategorinin bu alana ait, açık ve türe uygun olduğunu denetler; formdan gelen
 * kimliklere güvenilmez. Düzenlemede işlemin şimdiki hesapları ve kategorisi arşivde olsa da geçerlidir.
 */
export async function checkReferences(
  workspaceId: string,
  entry: EntryInput,
  current?: { accountId: string; toAccountId: string | null; categoryId: string | null },
): Promise<EntryErrors | null> {
  const db = getDb();
  const accountExists = async (id: string) => {
    const isOwn = id === current?.accountId || id === current?.toAccountId;
    const where = { id, workspaceId, ...(!isOwn && { isArchived: false }) };
    return (await db.financeAccount.count({ where })) > 0;
  };
  const categoryExists = async (id: string, kind: CategoryKind) => {
    const isOpen = {
      isArchived: false,
      OR: [{ parentId: null }, { parent: { isArchived: false } }],
    };
    const where = { id, workspaceId, kind, ...(id !== current?.categoryId && isOpen) };
    return (await db.category.count({ where })) > 0;
  };

  const [accountOk, toAccountOk, categoryOk] = await Promise.all([
    accountExists(entry.accountId),
    entry.type !== "TRANSFER" || accountExists(entry.toAccountId),
    entry.type === "TRANSFER" || categoryExists(entry.categoryId, entry.type),
  ]);
  if (accountOk && toAccountOk && categoryOk) return null;
  const accountError = "Bu hesap artık kullanılamıyor, başka hesap seç.";
  return {
    ...(!accountOk && { accountId: accountError }),
    ...(!toAccountOk && { toAccountId: accountError }),
    ...(!categoryOk && { categoryId: "Bu kategori artık kullanılamıyor, başkasını seç." }),
  };
}
