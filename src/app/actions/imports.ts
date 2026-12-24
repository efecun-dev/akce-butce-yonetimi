"use server";

import { refresh } from "next/cache";
import {
  importEntriesSchema,
  importRowsSchema,
  type ImportEntry,
  type ImportRow,
} from "@/lib/import-schema";
import { importEntries, reviewImport, type ImportResult, type RowReview } from "@/lib/imports";
import { can } from "@/lib/roles";
import { getWorkspaceContext } from "@/lib/workspaces";

export type ReviewResult = { ok: true; rows: RowReview[] } | { ok: false; error: string };

const forbidden = { ok: false, error: "İzleyiciler işlem ekleyemez." } as const;
const invalid = { ok: false, error: "Dosyadaki işlemler okunamadı. Dosyayı yeniden seç." } as const;

/** Ekstre satırları için yinelenenleri ve kategori önerilerini döner; hiçbir şey kaydetmez */
export async function checkImport(accountId: string, rows: ImportRow[]): Promise<ReviewResult> {
  const { active, user } = await getWorkspaceContext();
  if (!can(active.role, "transactions:write")) return forbidden;
  const parsed = importRowsSchema.safeParse(rows);
  if (!parsed.success) return invalid;
  try {
    const review = await reviewImport(active.id, user.id, String(accountId), parsed.data);
    return review
      ? { ok: true, rows: review }
      : { ok: false, error: "Bu hesap artık kullanılamıyor, başka hesap seç." };
  } catch (error) {
    console.error("Ekstre karşılaştırılamadı", error);
    return { ok: false, error: "İşlemler karşılaştırılamadı. Biraz sonra tekrar dene." };
  }
}

/** Seçilen ekstre satırlarını etkin alana ekler */
export async function saveImport(accountId: string, entries: ImportEntry[]): Promise<ImportResult> {
  const { active, user } = await getWorkspaceContext();
  if (!can(active.role, "transactions:write")) return forbidden;
  const parsed = importEntriesSchema.safeParse(entries);
  if (!parsed.success) return invalid;
  try {
    const result = await importEntries(active.id, user.id, String(accountId), parsed.data);
    if (result.ok) refresh();
    return result;
  } catch (error) {
    console.error("Ekstre kaydedilemedi", error);
    return { ok: false, error: "İşlemler kaydedilemedi. Biraz sonra tekrar dene." };
  }
}
