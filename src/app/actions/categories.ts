"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { insertDefaultCategories, lockWorkspace } from "@/lib/categories";
import { categorySchema, isSameName } from "@/lib/category-schema";
import { getDb } from "@/lib/db";
import type { Prisma } from "@/generated/prisma/client";
import { can } from "@/lib/roles";
import { getWorkspaceContext } from "@/lib/workspaces";
import type { ActionResult } from "./members";

export type CategoryFormState = {
  ok?: boolean;
  errors?: {
    name?: string;
    kind?: string;
    parentId?: string;
    color?: string;
    icon?: string;
    form?: string;
  };
};

const NO_PERMISSION = "Kategorileri yalnızca sahip ve yöneticiler değiştirebilir.";
const NOT_FOUND = "Kategori bulunamadı. Sayfayı yenileyip tekrar dene.";

/** Kategori ekler; formda id varsa o kategoriyi günceller (sahip ve yönetici) */
export async function saveCategory(
  _prev: CategoryFormState,
  formData: FormData,
): Promise<CategoryFormState> {
  const { active } = await getWorkspaceContext();
  if (!can(active.role, "settings:write")) return { errors: { form: NO_PERMISSION } };

  const text = (key: string) => String(formData.get(key) ?? "");
  const parsed = categorySchema.safeParse({
    name: text("name"),
    kind: text("kind"),
    parentId: text("parentId"),
    color: text("color"),
    icon: text("icon"),
  });
  if (!parsed.success) {
    const fields = z.flattenError(parsed.error).fieldErrors;
    return {
      errors: {
        name: fields.name?.[0],
        kind: fields.kind?.[0],
        parentId: fields.parentId?.[0],
        color: fields.color?.[0],
        icon: fields.icon?.[0],
      },
    };
  }

  const { name, parentId, icon } = parsed.data;
  const id = text("id");
  const workspaceId = active.id;

  const save = async (tx: Prisma.TransactionClient): Promise<CategoryFormState> => {
    // Aşağıdaki kontroller ile kayıt arasında başka bir istek ağacı değiştiremesin
    await lockWorkspace(tx, workspaceId);

    const current = id
      ? await tx.category.findFirst({
          where: { id, workspaceId },
          select: { kind: true, parentId: true, _count: { select: { children: true } } },
        })
      : null;
    if (id && !current) return { errors: { form: NOT_FOUND } };
    // Tür sonradan değişmez: gider kategorisindeki işlemler gelire dönüşemez
    const kind = current?.kind ?? parsed.data.kind;

    let color = parsed.data.color;
    if (parentId) {
      if (current?._count.children) {
        return {
          errors: { parentId: "Alt kategorisi olan kategori başka birinin altına girmez." },
        };
      }
      const parent = await tx.category.findFirst({
        where: { id: parentId, workspaceId, kind, parentId: null, isArchived: false, NOT: { id } },
        select: { color: true },
      });
      if (!parent) return { errors: { parentId: "Bu üst kategori artık kullanılamıyor." } };
      color = parent.color ?? color;
    }

    const siblings = await tx.category.findMany({
      where: { workspaceId, kind, parentId, NOT: { id } },
      select: { name: true, sortOrder: true, isArchived: true },
    });
    const sameName = siblings.find((c) => isSameName(c.name, name));
    if (sameName) {
      return {
        errors: {
          name: sameName.isArchived
            ? "Arşivde bu adda bir kategori var."
            : "Bu adda bir kategori zaten var.",
        },
      };
    }

    // Yeni ya da başka yere taşınan kategori listenin sonuna eklenir
    const last = Math.max(-1, ...siblings.map((c) => c.sortOrder));
    if (current) {
      const moved = current.parentId !== parentId;
      await tx.category.update({
        where: { id },
        data: { name, icon, color, parentId, ...(moved && { sortOrder: last + 1 }) },
      });
      // Alt kategoriler üst kategorinin rengini taşır
      if (current._count.children) {
        await tx.category.updateMany({ where: { parentId: id, workspaceId }, data: { color } });
      }
    } else {
      await tx.category.create({
        data: { workspaceId, name, kind, icon, color, parentId, sortOrder: last + 1 },
      });
    }
    return { ok: true };
  };

  try {
    const result = await getDb().$transaction(save);
    if (result.ok) refresh();
    return result;
  } catch (error) {
    console.error("Kategori kaydedilemedi", error);
    return { errors: { form: "Kategori kaydedilemedi. Biraz sonra tekrar dene." } };
  }
}

/** Kategoriyi (alt kategorileriyle birlikte) arşivler ya da arşivden çıkarır. İşlemleri silinmez. */
export async function setCategoryArchived(id: string, isArchived: boolean): Promise<ActionResult> {
  const { active } = await getWorkspaceContext();
  if (!can(active.role, "settings:write")) return { ok: false, error: NO_PERMISSION };

  const { count } = await getDb().category.updateMany({
    where: { id, workspaceId: active.id },
    data: { isArchived },
  });
  if (count === 0) return { ok: false, error: NOT_FOUND };
  refresh();
  return { ok: true };
}

/** Kendisinde ve alt kategorilerinde işlem ya da bütçe olmayan kategoriyi kalıcı olarak siler */
export async function deleteCategory(id: string): Promise<ActionResult> {
  const { active } = await getWorkspaceContext();
  if (!can(active.role, "settings:write")) return { ok: false, error: NO_PERMISSION };

  const unused = { transactions: { none: {} }, recurring: { none: {} }, budgets: { none: {} } };
  const { count } = await getDb().category.deleteMany({
    where: { id, workspaceId: active.id, ...unused, children: { every: unused } },
  });
  if (count === 0) {
    return {
      ok: false,
      error:
        "İşlemi, tekrarı ya da bütçesi olan kategori silinemez. Bunun yerine arşivleyebilirsin.",
    };
  }
  refresh();
  return { ok: true };
}

/** Hiç kategorisi olmayan etkin alana başlangıç kategorilerini ekler (sahip ve yönetici) */
export async function addDefaultCategories(): Promise<ActionResult> {
  const { active } = await getWorkspaceContext();
  if (!can(active.role, "settings:write")) return { ok: false, error: NO_PERMISSION };

  try {
    await getDb().$transaction(async (tx) => {
      // Kilit sayesinde iki kişi aynı anda basarsa kategoriler iki kez eklenmez
      await lockWorkspace(tx, active.id);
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
