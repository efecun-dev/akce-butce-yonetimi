"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import type { ActionResult } from "@/app/actions/members";
import { getBudgetAlert, type BudgetAlert } from "@/lib/budgets";
import { todayKey } from "@/lib/calendar";
import { recurrenceSchema, type RecurrenceInput } from "@/lib/recurrence";
import {
  createRecurring,
  deleteRecurring,
  setRecurringPaused,
  updateRecurring,
} from "@/lib/recurring";
import { can } from "@/lib/roles";
import { entrySchema, type EntryInput } from "@/lib/transaction-schema";
import {
  createEntry,
  deleteTransaction,
  updateEntry,
  type EntryErrors,
  type EntryResult,
} from "@/lib/transactions";
import { getWorkspaceContext } from "@/lib/workspaces";

export type EntryFormState = {
  ok?: boolean;
  errors?: EntryErrors;
  /** Kaydedilen gider limiti zorladıysa */
  budgetAlert?: BudgetAlert;
};

/** Etkin alana gelir, gider ya da transfer ekler; "Tekrar" seçildiyse tekrarlayan işlem kurar */
export async function addEntry(_prev: EntryFormState, formData: FormData): Promise<EntryFormState> {
  const { active, user } = await getWorkspaceContext();
  if (!can(active.role, "transactions:write")) {
    return { errors: { form: "İzleyiciler işlem ekleyemez." } };
  }
  return saveEntry(active.id, formData, (entry) => createEntry(active.id, user.id, entry), {
    saveRepeating: (entry, recurrence) => createRecurring(active.id, user.id, entry, recurrence),
  });
}

/** Etkin alandaki işlemi değiştirir; id istemcide bind ile verilir */
export async function editEntry(
  id: string,
  _prev: EntryFormState,
  formData: FormData,
): Promise<EntryFormState> {
  const { active } = await getWorkspaceContext();
  if (!can(active.role, "transactions:write")) {
    return { errors: { form: "İzleyiciler işlem düzenleyemez." } };
  }
  return saveEntry(active.id, formData, (entry) => updateEntry(active.id, String(id), entry));
}

/** Etkin alandaki işlemi kalıcı olarak siler */
export async function removeTransaction(id: string): Promise<ActionResult> {
  const { active } = await getWorkspaceContext();
  if (!can(active.role, "transactions:write")) {
    return { ok: false, error: "İzleyiciler işlem silemez." };
  }
  try {
    // Başkası az önce sildiyse de istenen olmuştur; liste yenilenir
    await deleteTransaction(active.id, String(id));
  } catch (error) {
    console.error("İşlem silinemedi", error);
    return { ok: false, error: "İşlem silinemedi. Biraz sonra tekrar dene." };
  }
  refresh();
  return { ok: true };
}

/** Tekrarlayan işlemi bundan sonrası için değiştirir */
export async function editRecurring(
  id: string,
  _prev: EntryFormState,
  formData: FormData,
): Promise<EntryFormState> {
  const { active } = await getWorkspaceContext();
  if (!can(active.role, "transactions:write")) {
    return { errors: { form: "İzleyiciler tekrarlayan işlemleri düzenleyemez." } };
  }
  return saveEntry(active.id, formData, null, {
    saveRepeating: (entry, recurrence) => updateRecurring(active.id, String(id), entry, recurrence),
  });
}

/** Tekrarı duraklatır ya da sürdürür */
export async function pauseRecurring(id: string, isPaused: boolean): Promise<ActionResult> {
  const { active } = await getWorkspaceContext();
  if (!can(active.role, "transactions:write")) {
    return { ok: false, error: "İzleyiciler tekrarlayan işlemleri değiştiremez." };
  }
  const found = await setRecurringPaused(active.id, String(id), isPaused === true);
  refresh();
  return found ? { ok: true } : { ok: false, error: "Bu tekrar silinmiş." };
}

/** Tekrarı siler; eklediği işlemler kalır */
export async function removeRecurring(id: string): Promise<ActionResult> {
  const { active } = await getWorkspaceContext();
  if (!can(active.role, "transactions:write")) {
    return { ok: false, error: "İzleyiciler tekrarlayan işlemleri silemez." };
  }
  try {
    await deleteRecurring(active.id, String(id));
  } catch (error) {
    console.error("Tekrar silinemedi", error);
    return { ok: false, error: "Tekrar silinemedi. Biraz sonra tekrar dene." };
  }
  refresh();
  return { ok: true };
}

/**
 * Formu doğrular, kaydeder ve sayfadaki verileri yeniler. Tekrar seçildiyse saveRepeating,
 * seçilmediyse save çalışır; save null ise tekrar zorunludur.
 */
async function saveEntry(
  workspaceId: string,
  formData: FormData,
  save: ((entry: EntryInput) => Promise<EntryResult>) | null,
  options: {
    saveRepeating?: (entry: EntryInput, recurrence: RecurrenceInput) => Promise<EntryResult>;
  } = {},
): Promise<EntryFormState> {
  const text = (key: string) => String(formData.get(key) ?? "");
  const parsed = entrySchema.safeParse({
    type: text("type"),
    amount: text("amount"),
    date: text("date"),
    accountId: text("accountId"),
    toAccountId: text("toAccountId"),
    categoryId: text("categoryId"),
    note: text("note"),
  });
  const { saveRepeating } = options;
  const recurrence =
    saveRepeating && (save === null || text("frequency") !== "")
      ? recurrenceSchema.safeParse({ frequency: text("frequency"), endDate: text("endDate") })
      : null;
  if (!parsed.success || recurrence?.success === false) {
    const fields = {
      ...(parsed.error && z.flattenError(parsed.error).fieldErrors),
      ...(recurrence?.error && z.flattenError(recurrence.error).fieldErrors),
    };
    return {
      errors: Object.fromEntries(Object.entries(fields).map(([key, list]) => [key, list?.[0]])),
    };
  }

  try {
    const result =
      saveRepeating && recurrence
        ? await saveRepeating(parsed.data, recurrence.data)
        : await save?.(parsed.data);
    if (result && !result.ok) return { errors: result.errors };
  } catch (error) {
    console.error("İşlem kaydedilemedi", error);
    return { errors: { form: "İşlem kaydedilemedi. Biraz sonra tekrar dene." } };
  }

  refresh();
  // İleri tarihte başlayan tekrar henüz gider eklemedi
  const isSpent = !recurrence || parsed.data.date <= todayKey();
  return { ok: true, budgetAlert: isSpent ? await findAlert(workspaceId, parsed.data) : undefined };
}

/** Uyarı hesaplanamazsa kayıt yine başarılıdır */
async function findAlert(workspaceId: string, entry: EntryInput) {
  if (entry.type !== "EXPENSE") return undefined;
  try {
    return (await getBudgetAlert(workspaceId, entry.categoryId, entry.date)) ?? undefined;
  } catch (error) {
    console.error("Limit uyarısı hesaplanamadı", error);
    return undefined;
  }
}
