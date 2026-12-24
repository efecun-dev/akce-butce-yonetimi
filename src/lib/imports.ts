import "server-only";
import { fromKurus, toKurus } from "@/lib/account-balance";
import { getDb } from "@/lib/db";
import type { ImportEntry, ImportRow, ImportTarget } from "@/lib/import-schema";
import { guessIcon, noteKey } from "@/lib/import-suggestions";
import { getEntryFormData, type EntryFormData } from "@/lib/transactions";

export type RowReview = {
  /** Hesapta aynı gün aynı tutarda kayıtlı bir işlem var */
  isDuplicate: boolean;
  /** Önerilen kategori ya da transfer hesabı */
  target: ImportTarget | null;
};

/** Öneri için bakılan son işlem sayısı */
const HISTORY_SIZE = 3000;

const dateKeyOf = (date: Date) => date.toISOString().slice(0, 10);
const signKey = (amount: number) => (amount < 0 ? "-" : "+");

/**
 * Ekstre satırlarını kayıtlı işlemlerle karşılaştırır. Hesap bu alanda açık değilse null döner.
 * Öneri önce aynı açıklamalı son işlemden, yoksa bilinen iş yeri adlarından gelir.
 */
export async function reviewImport(
  workspaceId: string,
  userId: string,
  accountId: string,
  rows: ImportRow[],
): Promise<RowReview[] | null> {
  const db = getDb();
  const options = await getEntryFormData(workspaceId, userId);
  if (!options.accounts.some((account) => account.id === accountId)) return null;

  const dates = rows.map((row) => row.date).sort();
  const select = {
    type: true,
    amount: true,
    date: true,
    note: true,
    accountId: true,
    toAccountId: true,
    categoryId: true,
  } as const;
  const ofAccount = { OR: [{ accountId }, { toAccountId: accountId }] };
  const [existing, history] = await Promise.all([
    db.transaction.findMany({
      where: {
        workspaceId,
        ...ofAccount,
        date: { gte: new Date(dates[0]), lte: new Date(dates[dates.length - 1]) },
      },
      select,
    }),
    db.transaction.findMany({
      where: {
        workspaceId,
        note: { not: null },
        // Transferin öbür hesabı yalnızca bu hesabın işlemlerinden anlaşılır
        OR: [{ type: { not: "TRANSFER" } }, ...ofAccount.OR],
      },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      take: HISTORY_SIZE,
      select,
    }),
  ]);

  type Saved = (typeof existing)[number];
  /** İşlemin bu hesaba etkisi: çıkan eksi, giren artı */
  const isIncoming = (t: Saved) =>
    t.type === "INCOME" || (t.type === "TRANSFER" && t.toAccountId === accountId);
  const effect = (t: Saved) => (isIncoming(t) ? 1 : -1) * toKurus(t.amount);

  // Aynı gün aynı tutarda iki alışveriş olabilir: her kayıt en çok bir satırı karşılar
  const saved = new Map<string, number>();
  for (const t of existing) {
    const key = `${dateKeyOf(t.date)}|${effect(t)}`;
    saved.set(key, (saved.get(key) ?? 0) + 1);
  }

  const usable = usableTargets(options, accountId);
  const learned = new Map<string, ImportTarget>();
  for (const t of history) {
    const name = noteKey(t.note);
    const other = t.toAccountId === accountId ? t.accountId : t.toAccountId;
    const target: ImportTarget =
      t.type === "TRANSFER" ? `account:${other}` : `category:${t.categoryId}`;
    const amount = effect(t);
    const key = `${signKey(amount)}${name}`;
    if (name && !learned.has(key) && usable(target, amount)) learned.set(key, target);
  }

  return rows.map(({ date, amount, note }) => {
    const key = `${date}|${amount}`;
    const left = saved.get(key) ?? 0;
    if (left > 0) saved.set(key, left - 1);
    return {
      isDuplicate: left > 0,
      target:
        learned.get(`${signKey(amount)}${noteKey(note)}`) ?? guessTarget(options, amount, note),
    };
  });
}

const kindOf = (amount: number) => (amount < 0 ? "EXPENSE" : "INCOME");

function guessTarget(
  { categories }: EntryFormData,
  amount: number,
  note: string | null,
): ImportTarget | null {
  const kind = kindOf(amount);
  const icon = guessIcon(kind, note);
  const category = icon && categories[kind].find((c) => c.icon === icon);
  return category ? `category:${category.id}` : null;
}

/** Hedefin bu alanda açık ve tutarın yönüne uygun olup olmadığını söyler */
function usableTargets({ accounts, categories }: EntryFormData, accountId: string) {
  const others = new Set(accounts.filter((a) => a.id !== accountId).map((a) => `account:${a.id}`));
  const byKind = {
    EXPENSE: new Set(categories.EXPENSE.map((c) => `category:${c.id}`)),
    INCOME: new Set(categories.INCOME.map((c) => `category:${c.id}`)),
  };
  return (target: string, amount: number) =>
    others.has(target) || byKind[kindOf(amount)].has(target);
}

export type ImportResult = { ok: true; count: number } | { ok: false; error: string };

/** Seçilen satırların hepsini ekler ya da hiçbirini eklemez */
export async function importEntries(
  workspaceId: string,
  userId: string,
  accountId: string,
  entries: ImportEntry[],
): Promise<ImportResult> {
  const options = await getEntryFormData(workspaceId, userId);
  if (!options.accounts.some((account) => account.id === accountId)) {
    return { ok: false, error: "Bu hesap artık kullanılamıyor, başka hesap seç." };
  }
  const usable = usableTargets(options, accountId);
  if (!entries.every((entry) => usable(entry.target, entry.amount))) {
    return {
      ok: false,
      error: "Seçtiğin bir kategori ya da hesap artık kullanılamıyor. Dosyayı yeniden seç.",
    };
  }

  const { count } = await getDb().transaction.createMany({
    data: entries.map(({ date, amount, note, target }) => {
      const id = target.slice(target.indexOf(":") + 1);
      const common = {
        workspaceId,
        createdById: userId,
        amount: fromKurus(Math.abs(amount)),
        date: new Date(date),
        note,
      };
      if (target.startsWith("category:")) {
        return { ...common, type: kindOf(amount), accountId, categoryId: id };
      }
      // Transferde para eksi satırda bu hesaptan çıkar, artı satırda bu hesaba girer
      return amount < 0
        ? { ...common, type: "TRANSFER" as const, accountId, toAccountId: id }
        : { ...common, type: "TRANSFER" as const, accountId: id, toAccountId: accountId };
    }),
  });
  return { ok: true, count };
}
