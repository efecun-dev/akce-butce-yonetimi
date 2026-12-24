"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import type { ActionResult } from "@/app/actions/members";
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

export type EntryFormState = { ok?: boolean; errors?: EntryErrors };

/** Etkin alana gelir, gider ya da transfer ekler (izleyici dışında herkes) */
export async function addEntry(_prev: EntryFormState, formData: FormData): Promise<EntryFormState> {
  const { active, user } = await getWorkspaceContext();
  if (!can(active.role, "transactions:write")) {
    return { errors: { form: "İzleyiciler işlem ekleyemez." } };
  }
  return saveEntry(formData, (entry) => createEntry(active.id, user.id, entry));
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
  return saveEntry(formData, (entry) => updateEntry(active.id, String(id), entry));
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

/** Formu doğrular, verilen işlevle kaydeder ve sayfadaki verileri yeniler */
async function saveEntry(
  formData: FormData,
  save: (entry: EntryInput) => Promise<EntryResult>,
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
  if (!parsed.success) {
    const fields = z.flattenError(parsed.error).fieldErrors;
    return {
      errors: Object.fromEntries(Object.entries(fields).map(([key, list]) => [key, list?.[0]])),
    };
  }

  try {
    const result = await save(parsed.data);
    if (!result.ok) return { errors: result.errors };
  } catch (error) {
    console.error("İşlem kaydedilemedi", error);
    return { errors: { form: "İşlem kaydedilemedi. Biraz sonra tekrar dene." } };
  }

  refresh();
  return { ok: true };
}
