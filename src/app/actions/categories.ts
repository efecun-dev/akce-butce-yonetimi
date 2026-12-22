"use server";

import { refresh } from "next/cache";
import { insertDefaultCategories } from "@/lib/categories";
import { getDb } from "@/lib/db";
import { can } from "@/lib/roles";
import { getWorkspaceContext } from "@/lib/workspaces";
import type { ActionResult } from "./members";

/** Hiç kategorisi olmayan etkin alana başlangıç kategorilerini ekler (sahip ve yönetici) */
export async function addDefaultCategories(): Promise<ActionResult> {
  const { active } = await getWorkspaceContext();
  if (!can(active.role, "settings:write")) {
    return { ok: false, error: "Kategorileri yalnızca sahip ve yöneticiler değiştirebilir." };
  }

  try {
    await getDb().$transaction(async (tx) => {
      // Alan satırı kilitlenir: iki kişi aynı anda basarsa kategoriler iki kez eklenmez
      await tx.$queryRaw`SELECT 1 FROM "workspaces" WHERE "id" = ${active.id} FOR UPDATE`;
      const count = await tx.category.count({ where: { workspaceId: active.id } });
      if (count === 0) await insertDefaultCategories(tx, active.id, active.type);
    });
  } catch (error) {
    console.error("Varsayılan kategoriler eklenemedi", error);
    return { ok: false, error: "Kategoriler eklenemedi. Biraz sonra tekrar dene." };
  }

  refresh();
  return { ok: true };
}
