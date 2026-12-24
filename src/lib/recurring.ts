import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { todayKey, type DateKey } from "@/lib/calendar";
import { getDb } from "@/lib/db";
import { advance, minRepeatStart, type Frequency, type RecurrenceInput } from "@/lib/recurrence";
import type { TransactionSummary } from "@/lib/transaction-list";
import type { EntryInput } from "@/lib/transaction-schema";
import { checkReferences, toEntryData, type EntryResult } from "@/lib/transactions";

const toKey = (date: Date): DateKey => date.toISOString().slice(0, 10);

/**
 * Günü gelen tekrarları işlem olarak ekler. Zamanlanmış görev gerekmez: alan her açıldığında çalışır,
 * uzun süre açılmadıysa arada kalan günleri de ekler. Duraklatılan ya da hesabı/kategorisi arşivde
 * olan kural işlem eklemeden ilerler; sonradan açılınca geçmiş günler topluca eklenmez.
 */
export async function addDueTransactions(workspaceId: string, today: DateKey = todayKey()) {
  const db = getDb();
  const rules = await db.recurringTransaction.findMany({
    where: { workspaceId, nextDate: { lte: new Date(today) } },
    include: {
      account: { select: { isArchived: true } },
      toAccount: { select: { isArchived: true } },
      category: { select: { isArchived: true, parent: { select: { isArchived: true } } } },
    },
  });

  for (const rule of rules) {
    const { id, type, amount, accountId, toAccountId, categoryId, note, createdById } = rule;
    const { due, nextDate } = advance(
      {
        frequency: rule.frequency,
        startDate: toKey(rule.startDate),
        nextDate: toKey(rule.nextDate),
        endDate: rule.endDate && toKey(rule.endDate),
      },
      today,
    );
    await db.$transaction(async (tx) => {
      // Kuralı ilk ilerleten ekler: iki sayfa aynı anda açılsa da işlem iki kez eklenmez
      const { count } = await tx.recurringTransaction.updateMany({
        where: { id, nextDate: rule.nextDate, updatedAt: rule.updatedAt },
        data: { nextDate: new Date(nextDate) },
      });
      if (count === 0 || rule.isPaused || isBlocked(rule)) return;
      await tx.transaction.createMany({
        data: due.map((day) => ({
          workspaceId,
          type,
          amount,
          accountId,
          toAccountId,
          categoryId,
          note,
          createdById,
          recurringId: id,
          date: new Date(day),
        })),
      });
    });
  }
}

type Archivable = { isArchived: boolean };
/** Hesabı ya da kategorisi arşivde olan kural işlem eklemez */
function isBlocked(rule: {
  account: Archivable;
  toAccount: Archivable | null;
  category: (Archivable & { parent: Archivable | null }) | null;
}): boolean {
  return [rule.account, rule.toAccount, rule.category, rule.category?.parent].some(
    (item) => item?.isArchived,
  );
}

/** Tekrarı kaydeder; ilk günü geldiyse bugüne kadarki işlemleri hemen ekler */
export async function createRecurring(
  workspaceId: string,
  userId: string,
  entry: EntryInput,
  { frequency, endDate }: RecurrenceInput,
): Promise<EntryResult> {
  if (entry.date < minRepeatStart()) {
    return { ok: false, errors: { date: "Tekrar en fazla bir yıl geriden başlayabilir." } };
  }
  if (endDate && endDate < entry.date) return END_BEFORE_START;
  const errors = await checkReferences(workspaceId, entry);
  if (errors) return { ok: false, errors };

  const { date, ...data } = toEntryData(entry);
  await getDb().recurringTransaction.create({
    data: {
      ...data,
      workspaceId,
      createdById: userId,
      frequency,
      startDate: date,
      nextDate: date,
      endDate: endDate && new Date(endDate),
    },
  });
  await addDueTransactions(workspaceId);
  return { ok: true };
}

/** Kuralı bundan sonraki tekrarlar için değiştirir; eklenmiş işlemlere dokunmaz */
export async function updateRecurring(
  workspaceId: string,
  id: string,
  entry: EntryInput,
  { frequency, endDate }: RecurrenceInput,
): Promise<EntryResult> {
  const db = getDb();
  const current = await db.recurringTransaction.findFirst({ where: { id, workspaceId } });
  if (!current) return { ok: false, errors: { form: DELETED } };

  const { date, ...data } = toEntryData(entry);
  const sameSchedule = entry.date === toKey(current.nextDate) && frequency === current.frequency;
  if (!sameSchedule && entry.date < todayKey()) {
    return { ok: false, errors: { date: "Sonraki tarih bugünden önce olamaz." } };
  }
  if (endDate && endDate < entry.date) return END_BEFORE_START;
  const errors = await checkReferences(workspaceId, entry, current);
  if (errors) return { ok: false, errors };

  const { count } = await db.recurringTransaction.updateMany({
    where: { id, workspaceId },
    data: {
      ...data,
      frequency,
      endDate: endDate && new Date(endDate),
      // Gün değişmediyse başlangıç korunur: ayın 31'i kısa ayda düzenlenince 28'ine kaymaz
      ...(!sameSchedule && { startDate: date, nextDate: date }),
    },
  });
  if (count === 0) return { ok: false, errors: { form: DELETED } };
  await addDueTransactions(workspaceId);
  return { ok: true };
}

const DELETED = "Bu tekrar silinmiş; değişiklik kaydedilmedi.";
const END_BEFORE_START: EntryResult = {
  ok: false,
  errors: { endDate: "Bitiş, ilk tarihten önce olamaz." },
};

export async function setRecurringPaused(workspaceId: string, id: string, isPaused: boolean) {
  const where = { id, workspaceId };
  const { count } = await getDb().recurringTransaction.updateMany({ where, data: { isPaused } });
  return count > 0;
}

/** Kuralı siler; eklediği işlemler sıradan işlem olarak kalır */
export async function deleteRecurring(workspaceId: string, id: string) {
  await getDb().recurringTransaction.deleteMany({ where: { id, workspaceId } });
}

export type RecurringSummary = Omit<TransactionSummary, "isRecurring"> & {
  /** date alanı sıradaki tekrarın günüdür */
  frequency: Frequency;
  endDate: DateKey | null;
  status: "active" | "paused" | "blocked" | "ended";
};

/** Alanın tekrarları: önce sürenler, sıradaki günü en yakın olan başta */
export async function listRecurring(workspaceId: string): Promise<RecurringSummary[]> {
  const rows = await getDb().recurringTransaction.findMany({
    where: { workspaceId },
    orderBy: [{ nextDate: "asc" }, { createdAt: "asc" }, { id: "asc" }],
    include: {
      account: { select: { name: true, isArchived: true } },
      toAccount: { select: { name: true, isArchived: true } },
      category: {
        select: {
          id: true,
          name: true,
          icon: true,
          color: true,
          isArchived: true,
          parent: { select: { isArchived: true } },
        },
      },
    } satisfies Prisma.RecurringTransactionInclude,
  });
  const summaries = rows.map((rule): RecurringSummary => {
    const { id, type, note, accountId, toAccountId, account, toAccount, category } = rule;
    const isEnded = rule.endDate !== null && rule.nextDate > rule.endDate;
    return {
      id,
      type,
      amount: rule.amount.toFixed(2),
      date: toKey(rule.nextDate),
      note,
      accountId,
      accountName: account.name,
      toAccountId,
      toAccountName: toAccount?.name ?? null,
      category: category && {
        id: category.id,
        name: category.name,
        icon: category.icon,
        color: category.color,
      },
      frequency: rule.frequency,
      endDate: rule.endDate && toKey(rule.endDate),
      status: isEnded ? "ended" : rule.isPaused ? "paused" : isBlocked(rule) ? "blocked" : "active",
    };
  });
  const rank = (rule: RecurringSummary) => (rule.status === "active" ? 0 : 1);
  return summaries.sort((a, b) => rank(a) - rank(b));
}
