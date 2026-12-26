"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { budgetSchema } from "@/lib/budget-schema";
import { copyPreviousBudgets, removeBudget, setBudget } from "@/lib/budgets";
import { isMonthKey } from "@/lib/month";
import { can } from "@/lib/roles";
import { getWorkspaceContext } from "@/lib/workspaces";
import type { ActionResult } from "./members";

export type BudgetFormState = {
  ok?: boolean;
  errors?: { amount?: string; alertThreshold?: string; form?: string };
};

/** Kopyalanan limit sayısı ya da hata */
export type CopyBudgetsResult = { ok: true; count: number } | { ok: false; error: string };

const NO_PERMISSION = "Bütçeleri yalnızca sahip ve yöneticiler değiştirebilir.";

/** Etkin alandaki kategorinin aylık limitini kaydeder (sahip ve yönetici) */
export async function saveBudget(
  _prev: BudgetFormState,
  formData: FormData,
): Promise<BudgetFormState> {
  const { active } = await getWorkspaceContext();
  if (!can(active.role, "settings:write")) return { errors: { form: NO_PERMISSION } };

  const text = (key: string) => String(formData.get(key) ?? "");
  const parsed = budgetSchema.safeParse({
    categoryId: text("categoryId"),
    month: text("month"),
    amount: text("amount"),
    alertThreshold: text("alertThreshold"),
  });
  if (!parsed.success) {
    const { amount, alertThreshold, categoryId, month } = z.flattenError(parsed.error).fieldErrors;
    return {
      errors: {
        amount: amount?.[0],
        alertThreshold: alertThreshold?.[0],
        ...((categoryId || month) && { form: "Kategori ya da ay geçersiz. Sayfayı yenile." }),
      },
    };
  }

  try {
    const found = await setBudget(active.id, parsed.data);
    if (!found) return { errors: { form: "Bu kategori artık kullanılamıyor. Sayfayı yenile." } };
  } catch (error) {
    console.error("Bütçe kaydedilemedi", error);
    return { errors: { form: "Bütçe kaydedilemedi. Biraz sonra tekrar dene." } };
  }
  refresh();
  return { ok: true };
}

/** Etkin alandaki kategorinin o aydaki limitini kaldırır (sahip ve yönetici) */
export async function clearBudget(categoryId: string, month: string): Promise<ActionResult> {
  const { active } = await getWorkspaceContext();
  if (!can(active.role, "settings:write")) return { ok: false, error: NO_PERMISSION };
  if (!isMonthKey(String(month))) return { ok: false, error: "Ay geçersiz. Sayfayı yenile." };
  try {
    await removeBudget(active.id, String(categoryId), month);
  } catch (error) {
    console.error("Bütçe kaldırılamadı", error);
    return { ok: false, error: "Bütçe kaldırılamadı. Biraz sonra tekrar dene." };
  }
  refresh();
  return { ok: true };
}

/** Etkin alanda önceki ayın limitlerini, bu ay limiti olmayan kategorilere kopyalar */
export async function copyBudgets(month: string): Promise<CopyBudgetsResult> {
  const { active } = await getWorkspaceContext();
  if (!can(active.role, "settings:write")) return { ok: false, error: NO_PERMISSION };
  if (!isMonthKey(String(month))) return { ok: false, error: "Ay geçersiz. Sayfayı yenile." };
  let count: number;
  try {
    count = await copyPreviousBudgets(active.id, month);
  } catch (error) {
    console.error("Bütçeler kopyalanamadı", error);
    return { ok: false, error: "Limitler kopyalanamadı. Biraz sonra tekrar dene." };
  }
  refresh();
  return { ok: true, count };
}
