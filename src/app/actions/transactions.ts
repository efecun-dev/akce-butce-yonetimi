"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { can } from "@/lib/roles";
import { entrySchema } from "@/lib/transaction-schema";
import { createEntry, type EntryErrors } from "@/lib/transactions";
import { getWorkspaceContext } from "@/lib/workspaces";

export type EntryFormState = { ok?: boolean; errors?: EntryErrors };

/** Etkin alana gelir ya da gider ekler (izleyici dışında herkes) */
export async function addEntry(_prev: EntryFormState, formData: FormData): Promise<EntryFormState> {
  const { active, user } = await getWorkspaceContext();
  if (!can(active.role, "transactions:write")) {
    return { errors: { form: "İzleyiciler işlem ekleyemez." } };
  }

  const text = (key: string) => String(formData.get(key) ?? "");
  const parsed = entrySchema.safeParse({
    type: text("type"),
    amount: text("amount"),
    date: text("date"),
    accountId: text("accountId"),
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
    const result = await createEntry(active.id, user.id, parsed.data);
    if (!result.ok) return { errors: result.errors };
  } catch (error) {
    console.error("İşlem kaydedilemedi", error);
    return { errors: { form: "İşlem kaydedilemedi. Biraz sonra tekrar dene." } };
  }

  refresh();
  return { ok: true };
}
