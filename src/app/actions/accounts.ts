"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { accountSchema, toAccountData } from "@/lib/account-schema";
import { getDb } from "@/lib/db";
import { can } from "@/lib/roles";
import { getWorkspaceContext } from "@/lib/workspaces";
import type { ActionResult } from "./members";

export type AccountFormState = {
  ok?: boolean;
  errors?: { name?: string; type?: string; color?: string; amount?: string; form?: string };
};

const NO_PERMISSION = "Hesapları yalnızca sahip ve yöneticiler değiştirebilir.";
const NOT_FOUND = "Hesap bulunamadı. Sayfayı yenileyip tekrar dene.";

/** Hesap ekler; formda id varsa o hesabı günceller (sahip ve yönetici) */
export async function saveAccount(
  _prev: AccountFormState,
  formData: FormData,
): Promise<AccountFormState> {
  const { active } = await getWorkspaceContext();
  if (!can(active.role, "settings:write")) return { errors: { form: NO_PERMISSION } };

  const text = (key: string) => String(formData.get(key) ?? "");
  const parsed = accountSchema.safeParse({
    name: text("name"),
    type: text("type"),
    color: text("color"),
    amount: text("amount"),
  });
  if (!parsed.success) {
    const fields = z.flattenError(parsed.error).fieldErrors;
    return {
      errors: {
        name: fields.name?.[0],
        type: fields.type?.[0],
        color: fields.color?.[0],
        amount: fields.amount?.[0],
      },
    };
  }

  const data = toAccountData(parsed.data);
  const id = text("id");
  const db = getDb();
  const sameName = await db.financeAccount.findFirst({
    where: {
      workspaceId: active.id,
      name: { equals: data.name, mode: "insensitive" },
      ...(id && { id: { not: id } }),
    },
    select: { isArchived: true },
  });
  if (sameName) {
    return {
      errors: {
        name: sameName.isArchived
          ? "Arşivde bu adda bir hesap var."
          : "Bu adda bir hesap zaten var.",
      },
    };
  }

  if (id) {
    // workspaceId koşulu başka alanın hesabının değiştirilmesini engeller
    const { count } = await db.financeAccount.updateMany({
      where: { id, workspaceId: active.id },
      data,
    });
    if (count === 0) return { errors: { form: NOT_FOUND } };
  } else {
    await db.financeAccount.create({ data: { ...data, workspaceId: active.id } });
  }

  refresh();
  return { ok: true };
}

/** Hesabı arşivler ya da arşivden çıkarır. İşlemleri silinmez. */
export async function setAccountArchived(id: string, isArchived: boolean): Promise<ActionResult> {
  const { active } = await getWorkspaceContext();
  if (!can(active.role, "settings:write")) return { ok: false, error: NO_PERMISSION };

  const { count } = await getDb().financeAccount.updateMany({
    where: { id, workspaceId: active.id },
    data: { isArchived },
  });
  if (count === 0) return { ok: false, error: NOT_FOUND };
  refresh();
  return { ok: true };
}

/** Hiç işlemi olmayan hesabı kalıcı olarak siler */
export async function deleteAccount(id: string): Promise<ActionResult> {
  const { active } = await getWorkspaceContext();
  if (!can(active.role, "settings:write")) return { ok: false, error: NO_PERMISSION };

  // Koşullar tek sorguda: kontrol ile silme arasında işlem eklenirse hesap silinmez
  const { count } = await getDb().financeAccount.deleteMany({
    where: {
      id,
      workspaceId: active.id,
      transactions: { none: {} },
      incomingTransfers: { none: {} },
      recurring: { none: {} },
      incomingRecurring: { none: {} },
    },
  });
  if (count === 0) {
    return {
      ok: false,
      error: "İşlemi ya da tekrarı olan hesap silinemez. Bunun yerine arşivleyebilirsin.",
    };
  }
  refresh();
  return { ok: true };
}
